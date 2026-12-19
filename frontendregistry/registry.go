// Package frontendregistry installs versioned frontend source into consumer repositories.
// Installed files are owned source, not a runtime dependency: consumers may inspect, test, and
// deliberately adapt them. Check reports drift; Sync is the explicit destructive update operation.
package frontendregistry

import (
	"embed"
	"encoding/json"
	"errors"
	"fmt"
	"io/fs"
	"os"
	"path"
	"sort"
	"strings"

	"github.com/platform-upstream/app-foundation/internal/sourcetree"
)

//go:embed registry.json sources
var content embed.FS

type manifest struct {
	Version int               `json:"version"`
	Modules map[string]Module `json:"modules"`
	Files   []File            `json:"files"`
}

type Module struct {
	Description string   `json:"description"`
	Requires    []string `json:"requires,omitempty"`
	// Packages are npm packages the module's source imports, at exact versions: Sync and Install
	// put them into the app's package.json dependencies, Check reports a missing or other version.
	Packages map[string]string `json:"packages,omitempty"`
	// DevPackages are build tools the module needs (devDependencies), pinned the same way.
	DevPackages map[string]string `json:"devPackages,omitempty"`
}

// File maps one embedded registry source to its consumer-relative target. With Block set, the
// source is not the whole target but one managed block inside it, between the markers
// `<!-- frontend-registry:begin <block> -->` and `<!-- frontend-registry:end <block> -->` (for
// example the design rules inside an app's AGENTS.md, whose other text stays the app's own).
type File struct {
	Module string `json:"module"`
	Source string `json:"source"`
	Target string `json:"target"`
	Block  string `json:"block,omitempty"`
}

// Difference describes one missing or changed registry-owned target.
type Difference struct {
	Target string
	Reason string
}

// Registry is the validated embedded frontend registry.
type Registry struct {
	manifest manifest
}

// Load validates and returns the embedded registry.
func Load() (*Registry, error) {
	raw, err := fs.ReadFile(content, "registry.json")
	if err != nil {
		return nil, fmt.Errorf("read frontend registry: %w", err)
	}
	var value manifest
	if err := json.Unmarshal(raw, &value); err != nil {
		return nil, fmt.Errorf("decode frontend registry: %w", err)
	}
	if err := validateManifest(value); err != nil {
		return nil, err
	}
	return &Registry{manifest: value}, nil
}

// Version returns the source-registry format version.
func (registry *Registry) Version() int { return registry.manifest.Version }

// Modules returns module descriptions keyed by stable module name.
func (registry *Registry) Modules() map[string]string {
	result := make(map[string]string, len(registry.manifest.Modules))
	for name, module := range registry.manifest.Modules {
		result[name] = module.Description
	}
	return result
}

// Files returns the files selected by module name. No names means every module.
func (registry *Registry) Files(modules ...string) ([]File, error) {
	selected, err := registry.selectedModules(modules)
	if err != nil {
		return nil, err
	}
	var result []File
	for _, file := range registry.manifest.Files {
		if selected[file.Module] {
			result = append(result, file)
		}
	}
	return result, nil
}

// Install writes absent selected files and refuses to replace drifted files.
func (registry *Registry) Install(target string, modules ...string) error {
	return registry.write(target, false, modules...)
}

// Sync writes every selected file, deliberately replacing consumer drift.
func (registry *Registry) Sync(target string, modules ...string) error {
	return registry.write(target, true, modules...)
}

// Check reports missing or byte-different selected files.
func (registry *Registry) Check(target string, modules ...string) ([]Difference, error) {
	files, err := registry.Files(modules...)
	if err != nil {
		return nil, err
	}
	if _, err := os.Lstat(target); errors.Is(err, os.ErrNotExist) {
		differences := make([]Difference, 0, len(files))
		for _, file := range files {
			differences = append(differences, Difference{Target: file.Target, Reason: "missing"})
		}
		if packages, err := registry.Packages(modules...); err != nil {
			return nil, err
		} else if more, _ := packageDifferences(nil, false, packages); len(more) > 0 {
			differences = append(differences, more...)
		}
		return differences, nil
	} else if err != nil {
		return nil, fmt.Errorf("inspect frontend registry target: %w", err)
	}
	tree, err := sourcetree.Open(target)
	if err != nil {
		return nil, fmt.Errorf("open frontend registry target: %w", err)
	}
	defer tree.Close()
	var differences []Difference
	packages, err := registry.Packages(modules...)
	if err != nil {
		return nil, err
	}
	for _, file := range files {
		expected, err := fs.ReadFile(content, file.Source)
		if err != nil {
			return nil, fmt.Errorf("read registry source %q: %w", file.Source, err)
		}
		if file.Target == PackageJSON && file.Block == "" && len(packages) > 0 {
			// A registry-owned package.json (the template's) carries the modules' packages too.
			if expected, _, err = applyPackages(expected, true, packages, true); err != nil {
				return nil, err
			}
		}
		actual, err := tree.ReadFile(file.Target)
		switch {
		case errors.Is(err, os.ErrNotExist):
			differences = append(differences, Difference{Target: file.Target, Reason: "missing"})
		case err != nil:
			return nil, fmt.Errorf("read target %q: %w", file.Target, err)
		case file.Block != "":
			current, found := findBlock(string(actual), file.Block)
			switch {
			case !found:
				differences = append(differences, Difference{Target: file.Target, Reason: "missing block " + file.Block})
			case current != blockText(file.Block, expected):
				differences = append(differences, Difference{Target: file.Target, Reason: "changed block " + file.Block})
			}
		case string(actual) != string(expected):
			differences = append(differences, Difference{Target: file.Target, Reason: "changed"})
		}
	}
	if len(packages) > 0 {
		data, err := tree.ReadFile(PackageJSON)
		if err != nil && !errors.Is(err, os.ErrNotExist) {
			return nil, fmt.Errorf("read target %q: %w", PackageJSON, err)
		}
		found := err == nil
		more, err := packageDifferences(data, found, packages)
		if err != nil {
			return nil, err
		}
		differences = append(differences, more...)
	}
	return differences, nil
}

func (registry *Registry) write(target string, overwrite bool, modules ...string) error {
	files, err := registry.Files(modules...)
	if err != nil {
		return err
	}
	if target == "" {
		return errors.New("frontend registry target is required")
	}
	if err := os.MkdirAll(target, 0o755); err != nil {
		return fmt.Errorf("create frontend registry target: %w", err)
	}
	tree, err := sourcetree.Open(target)
	if err != nil {
		return fmt.Errorf("open frontend registry target: %w", err)
	}
	defer tree.Close()
	type pendingFile struct {
		file File
		data []byte
	}
	pending := make([]pendingFile, 0, len(files))
	blocks := map[string]int{}
	for _, file := range files {
		data, err := fs.ReadFile(content, file.Source)
		if err != nil {
			return fmt.Errorf("read registry source %q: %w", file.Source, err)
		}
		if err := tree.CheckParents(file.Target); err != nil {
			return fmt.Errorf("inspect target %q: %w", file.Target, err)
		}
		if file.Block != "" {
			// Several blocks may share one target: later blocks build on the pending text.
			var current []byte
			index, queued := blocks[file.Target]
			if queued {
				current = pending[index].data
			} else {
				actual, readErr := tree.ReadFile(file.Target)
				if readErr != nil && !errors.Is(readErr, os.ErrNotExist) {
					return fmt.Errorf("read target %q: %w", file.Target, readErr)
				}
				current = actual
			}
			next, changed, err := placeBlock(string(current), file.Block, data, overwrite)
			if err != nil {
				return fmt.Errorf("target %q: %w", file.Target, err)
			}
			switch {
			case queued:
				pending[index].data = []byte(next)
			case changed:
				blocks[file.Target] = len(pending)
				pending = append(pending, pendingFile{file: file, data: []byte(next)})
			}
			continue
		}
		if !overwrite {
			actual, readErr := tree.ReadFile(file.Target)
			switch {
			case readErr == nil && string(actual) == string(data):
				continue
			case readErr == nil:
				return fmt.Errorf("target %q differs; use sync to replace registry-owned source", file.Target)
			case !errors.Is(readErr, os.ErrNotExist):
				return fmt.Errorf("read target %q: %w", file.Target, readErr)
			}
		}
		pending = append(pending, pendingFile{file: file, data: data})
	}
	packages, err := registry.Packages(modules...)
	if err != nil {
		return err
	}
	if len(packages) > 0 {
		// package.json may come from this very run (the template module) or be the app's own.
		index := -1
		for i, item := range pending {
			if item.file.Target == PackageJSON && item.file.Block == "" {
				index = i
			}
		}
		var current []byte
		found := index >= 0
		if found {
			current = pending[index].data
		} else {
			if err := tree.CheckParents(PackageJSON); err != nil {
				return fmt.Errorf("inspect target %q: %w", PackageJSON, err)
			}
			actual, readErr := tree.ReadFile(PackageJSON)
			switch {
			case readErr == nil:
				current, found = actual, true
			case !errors.Is(readErr, os.ErrNotExist):
				return fmt.Errorf("read target %q: %w", PackageJSON, readErr)
			}
		}
		next, changed, err := applyPackages(current, found, packages, overwrite)
		if err != nil {
			return err
		}
		switch {
		case index >= 0:
			pending[index].data = next
		case changed:
			pending = append(pending, pendingFile{file: File{Target: PackageJSON}, data: next})
		}
	}
	for _, item := range pending {
		if err := tree.AtomicWrite(item.file.Target, item.data); err != nil {
			return fmt.Errorf("write target %q: %w", item.file.Target, err)
		}
	}
	return nil
}

func (registry *Registry) selectedModules(names []string) (map[string]bool, error) {
	result := make(map[string]bool, len(registry.manifest.Modules))
	if len(names) == 0 {
		for name := range registry.manifest.Modules {
			result[name] = true
		}
		return result, nil
	}
	for _, name := range names {
		if _, ok := registry.manifest.Modules[name]; !ok {
			return nil, fmt.Errorf("unknown frontend registry module %q", name)
		}
		result[name] = true
	}
	for changed := true; changed; {
		changed = false
		for name := range result {
			for _, dependency := range registry.manifest.Modules[name].Requires {
				if !result[dependency] {
					result[dependency] = true
					changed = true
				}
			}
		}
	}
	return result, nil
}

func validateManifest(value manifest) error {
	if value.Version != 1 {
		return fmt.Errorf("unsupported frontend registry version %d", value.Version)
	}
	if len(value.Modules) == 0 || len(value.Files) == 0 {
		return errors.New("frontend registry must contain modules and files")
	}
	for name, module := range value.Modules {
		if module.Description == "" {
			return fmt.Errorf("frontend registry module %q has no description", name)
		}
		for _, dependency := range module.Requires {
			if dependency == name {
				return fmt.Errorf("frontend registry module %q depends on itself", name)
			}
			if _, ok := value.Modules[dependency]; !ok {
				return fmt.Errorf("frontend registry module %q requires unknown module %q", name, dependency)
			}
		}
	}
	if err := validatePackages(value); err != nil {
		return err
	}
	seen := make(map[string]bool, len(value.Files))
	blockTargets := map[string]bool{}
	for _, file := range value.Files {
		if _, ok := value.Modules[file.Module]; !ok {
			return fmt.Errorf("registry file %q has unknown module %q", file.Target, file.Module)
		}
		if !safeRelative(file.Source) || !strings.HasPrefix(file.Source, "sources/") {
			return fmt.Errorf("unsafe registry source %q", file.Source)
		}
		if !safeRelative(file.Target) {
			return fmt.Errorf("unsafe registry target %q", file.Target)
		}
		if _, err := fs.Stat(content, file.Source); err != nil {
			return fmt.Errorf("missing registry source %q: %w", file.Source, err)
		}
		if file.Block != "" {
			if !validBlockName(file.Block) {
				return fmt.Errorf("registry file %q has an invalid block name %q", file.Target, file.Block)
			}
			key := file.Target + "#" + file.Block
			if seen[file.Target] || blockTargets[key] {
				return fmt.Errorf("duplicate registry target %q", key)
			}
			blockTargets[key] = true
			blockTargets[file.Target] = true
			continue
		}
		if seen[file.Target] || blockTargets[file.Target] {
			return fmt.Errorf("duplicate registry target %q", file.Target)
		}
		seen[file.Target] = true
	}
	return nil
}

func validBlockName(name string) bool {
	if name == "" {
		return false
	}
	for _, r := range name {
		if (r < 'a' || r > 'z') && (r < '0' || r > '9') && r != '-' {
			return false
		}
	}
	return true
}

func blockMarkers(name string) (string, string) {
	return "<!-- frontend-registry:begin " + name + " -->", "<!-- frontend-registry:end " + name + " -->"
}

// blockText is a managed block as it stands in the target: the markers around the source.
func blockText(name string, source []byte) string {
	begin, end := blockMarkers(name)
	body := string(source)
	if body != "" && !strings.HasSuffix(body, "\n") {
		body += "\n"
	}
	return begin + "\n" + body + end
}

// findBlock returns the block (markers included) when the text holds both of its markers.
func findBlock(text, name string) (string, bool) {
	begin, end := blockMarkers(name)
	start := strings.Index(text, begin)
	if start < 0 {
		return "", false
	}
	stop := strings.Index(text[start:], end)
	if stop < 0 {
		return "", false
	}
	return text[start : start+stop+len(end)], true
}

// placeBlock puts the block into text: appended when absent (Install and Sync alike; the rest of
// the file stays), replaced when it differs and overwrite is set, an error otherwise.
func placeBlock(text, name string, source []byte, overwrite bool) (string, bool, error) {
	want := blockText(name, source)
	begin, _ := blockMarkers(name)
	current, found := findBlock(text, name)
	switch {
	case found && current == want:
		return text, false, nil
	case found && !overwrite:
		return "", false, fmt.Errorf("block %s differs; use sync to replace registry-owned source", name)
	case found:
		return strings.Replace(text, current, want, 1), true, nil
	case strings.Contains(text, begin):
		return "", false, fmt.Errorf("block %s has a begin marker without its end marker", name)
	case text == "":
		return want + "\n", true, nil
	default:
		sep := "\n"
		if !strings.HasSuffix(text, "\n") {
			sep = "\n\n"
		} else if !strings.HasSuffix(text, "\n\n") {
			sep = "\n"
		} else {
			sep = ""
		}
		return text + sep + want + "\n", true, nil
	}
}

func safeRelative(name string) bool {
	return name != "" && name == path.Clean(name) && name != "." && !path.IsAbs(name) && !strings.HasPrefix(name, "../")
}

// SortedModuleNames returns stable module names for command output.
func (registry *Registry) SortedModuleNames() []string {
	names := make([]string, 0, len(registry.manifest.Modules))
	for name := range registry.manifest.Modules {
		names = append(names, name)
	}
	sort.Strings(names)
	return names
}
