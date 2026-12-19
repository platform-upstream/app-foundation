package frontendregistry

import (
	"bytes"
	"encoding/json"
	"errors"
	"fmt"
	"regexp"
	"sort"
	"strings"
)

// The npm packages a module brings (registry.json "packages" and "devPackages"): the module's
// source imports them, so the app's package.json must list them at the module's pinned version.
// Sync and Install write them into the target's package.json (dependencies or devDependencies,
// keys sorted as pnpm keeps them); Check reports a missing or different version. The lockfile stays
// the app's: `pnpm install` after a sync.

// PackageJSON is the consumer-relative file the module packages go into.
const PackageJSON = "package.json"

var (
	npmName     = regexp.MustCompile(`^(?:@[a-z0-9][a-z0-9._-]*/)?[a-z0-9][a-z0-9._-]*$`)
	exactSemver = regexp.MustCompile(`^\d+\.\d+\.\d+(?:-[0-9A-Za-z.-]+)?$`)
)

// Package is one npm package a module pins.
type Package struct {
	Name    string
	Version string
	// Dev is true for a build tool (devDependencies), false for code the app ships (dependencies).
	Dev bool
}

// Packages returns the npm packages of the selected modules (their requirements included), sorted
// by name. No names means every module.
func (registry *Registry) Packages(modules ...string) ([]Package, error) {
	selected, err := registry.selectedModules(modules)
	if err != nil {
		return nil, err
	}
	byName := map[string]Package{}
	for name := range selected {
		module := registry.manifest.Modules[name]
		for pkg, version := range module.Packages {
			byName[pkg] = Package{Name: pkg, Version: version}
		}
		for pkg, version := range module.DevPackages {
			byName[pkg] = Package{Name: pkg, Version: version, Dev: true}
		}
	}
	result := make([]Package, 0, len(byName))
	for _, pkg := range byName {
		result = append(result, pkg)
	}
	sort.Slice(result, func(i, j int) bool { return result[i].Name < result[j].Name })
	return result, nil
}

func validatePackages(value manifest) error {
	seen := map[string]string{}
	for name, module := range value.Modules {
		for _, set := range []map[string]string{module.Packages, module.DevPackages} {
			for pkg, version := range set {
				if !npmName.MatchString(pkg) {
					return fmt.Errorf("frontend registry module %q has an invalid npm package name %q", name, pkg)
				}
				if !exactSemver.MatchString(version) {
					return fmt.Errorf("frontend registry module %q pins %s to %q: an exact version (1.2.3) only", name, pkg, version)
				}
				if other, ok := seen[pkg]; ok && other != version {
					return fmt.Errorf("frontend registry pins %s twice (%s and %s)", pkg, other, version)
				}
				seen[pkg] = version
			}
		}
		for pkg := range module.Packages {
			if _, both := module.DevPackages[pkg]; both {
				return fmt.Errorf("frontend registry module %q lists %s as package and dev package", name, pkg)
			}
		}
	}
	return nil
}

// packageDifferences compares the target's package.json with the pinned packages.
func packageDifferences(data []byte, found bool, packages []Package) ([]Difference, error) {
	if len(packages) == 0 {
		return nil, nil
	}
	if !found {
		return []Difference{{Target: PackageJSON, Reason: "missing (the modules need npm packages: " + packageList(packages) + ")"}}, nil
	}
	doc, err := parseObject(data)
	if err != nil {
		return nil, fmt.Errorf("read %s: %w", PackageJSON, err)
	}
	deps, err := doc.object("dependencies")
	if err != nil {
		return nil, err
	}
	dev, err := doc.object("devDependencies")
	if err != nil {
		return nil, err
	}
	var differences []Difference
	for _, pkg := range packages {
		have, where := "", ""
		if v, ok := deps.stringValue(pkg.Name); ok {
			have, where = v, "dependencies"
		} else if v, ok := dev.stringValue(pkg.Name); ok {
			have, where = v, "devDependencies"
		}
		want := "dependencies"
		if pkg.Dev {
			want = "devDependencies"
		}
		switch {
		case where == "":
			differences = append(differences, Difference{Target: PackageJSON, Reason: fmt.Sprintf("missing %s %s %s", want, pkg.Name, pkg.Version)})
		case have != pkg.Version:
			differences = append(differences, Difference{Target: PackageJSON, Reason: fmt.Sprintf("%s %s is %s, the registry pins %s", where, pkg.Name, have, pkg.Version)})
		}
	}
	return differences, nil
}

// applyPackages returns package.json with the packages at their pinned versions, and whether it
// changed. Without overwrite a different version is an error (Install never replaces drift).
func applyPackages(data []byte, found bool, packages []Package, overwrite bool) ([]byte, bool, error) {
	if len(packages) == 0 {
		return data, false, nil
	}
	if !found {
		data = []byte("{\n  \"private\": true\n}\n")
	}
	doc, err := parseObject(data)
	if err != nil {
		return nil, false, fmt.Errorf("read %s: %w", PackageJSON, err)
	}
	deps, err := doc.object("dependencies")
	if err != nil {
		return nil, false, err
	}
	dev, err := doc.object("devDependencies")
	if err != nil {
		return nil, false, err
	}
	changed := !found
	for _, pkg := range packages {
		home, other := deps, dev
		if pkg.Dev {
			home, other = dev, deps
		}
		// A package already in the other list stays there (an app may ship a build tool or the
		// other way round); only its version is the registry's.
		target := home
		if _, ok := other.stringValue(pkg.Name); ok {
			if _, inHome := home.stringValue(pkg.Name); !inHome {
				target = other
			}
		}
		have, ok := target.stringValue(pkg.Name)
		if ok && have == pkg.Version {
			continue
		}
		if ok && !overwrite {
			return nil, false, fmt.Errorf("%s: %s is %s, the registry pins %s; use sync to replace it", PackageJSON, pkg.Name, have, pkg.Version)
		}
		target.set(pkg.Name, pkg.Version)
		changed = true
	}
	if !changed {
		return data, false, nil
	}
	deps.sortKeys()
	dev.sortKeys()
	if len(deps.keys) > 0 {
		doc.setObject("dependencies", deps)
	}
	if len(dev.keys) > 0 {
		doc.setObject("devDependencies", dev)
	}
	out, err := doc.marshal()
	if err != nil {
		return nil, false, err
	}
	return out, true, nil
}

func packageList(packages []Package) string {
	names := make([]string, 0, len(packages))
	for _, pkg := range packages {
		names = append(names, pkg.Name+"@"+pkg.Version)
	}
	return strings.Join(names, ", ")
}

// orderedObject is a JSON object that keeps its key order (package.json is read by people).
type orderedObject struct {
	keys   []string
	values map[string]json.RawMessage
}

func parseObject(data []byte) (*orderedObject, error) {
	decoder := json.NewDecoder(bytes.NewReader(data))
	decoder.UseNumber()
	token, err := decoder.Token()
	if err != nil {
		return nil, err
	}
	if delim, ok := token.(json.Delim); !ok || delim != '{' {
		return nil, errors.New("not a JSON object")
	}
	object := &orderedObject{values: map[string]json.RawMessage{}}
	for decoder.More() {
		token, err := decoder.Token()
		if err != nil {
			return nil, err
		}
		key, ok := token.(string)
		if !ok {
			return nil, errors.New("object key is not a string")
		}
		var raw json.RawMessage
		if err := decoder.Decode(&raw); err != nil {
			return nil, err
		}
		if _, dup := object.values[key]; !dup {
			object.keys = append(object.keys, key)
		}
		object.values[key] = raw
	}
	if _, err := decoder.Token(); err != nil {
		return nil, err
	}
	if decoder.More() {
		return nil, errors.New("text after the JSON object")
	}
	return object, nil
}

// object returns the nested object at key (empty when absent).
func (object *orderedObject) object(key string) (*orderedObject, error) {
	raw, ok := object.values[key]
	if !ok {
		return &orderedObject{values: map[string]json.RawMessage{}}, nil
	}
	nested, err := parseObject(raw)
	if err != nil {
		return nil, fmt.Errorf("%s %q: %w", PackageJSON, key, err)
	}
	return nested, nil
}

func (object *orderedObject) stringValue(key string) (string, bool) {
	raw, ok := object.values[key]
	if !ok {
		return "", false
	}
	var value string
	if json.Unmarshal(raw, &value) != nil {
		return "", false
	}
	return value, true
}

func (object *orderedObject) set(key, value string) {
	raw, _ := json.Marshal(value)
	if _, ok := object.values[key]; !ok {
		object.keys = append(object.keys, key)
	}
	object.values[key] = raw
}

func (object *orderedObject) sortKeys() { sort.Strings(object.keys) }

func (object *orderedObject) setObject(key string, nested *orderedObject) {
	raw, _ := nested.marshal()
	if _, ok := object.values[key]; !ok {
		object.keys = append(object.keys, key)
	}
	object.values[key] = raw
}

// marshal writes the object with two-space indents and a final newline, as npm and pnpm do.
func (object *orderedObject) marshal() ([]byte, error) {
	var compact bytes.Buffer
	compact.WriteByte('{')
	for i, key := range object.keys {
		if i > 0 {
			compact.WriteByte(',')
		}
		name, _ := json.Marshal(key)
		compact.Write(name)
		compact.WriteByte(':')
		compact.Write(object.values[key])
	}
	compact.WriteByte('}')
	var flat, out bytes.Buffer
	if err := json.Compact(&flat, compact.Bytes()); err != nil {
		return nil, err
	}
	if err := json.Indent(&out, flat.Bytes(), "", "  "); err != nil {
		return nil, err
	}
	out.WriteByte('\n')
	return out.Bytes(), nil
}
