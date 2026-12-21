package frontendregistry

import (
	"path"
	"strings"
)

// DesignSource is the registry source sources/design/<name> of the module `design` as embedded
// (design-check.mjs, tokens.css, Design.tsx …), for tools that run or read the module's own files
// instead of a copy.
func DesignSource(name string) ([]byte, error) {
	return content.ReadFile(path.Join("sources/design", path.Clean("/" + name)[1:]))
}

// DesignComponentFiles are the names of the module's component files, "Design.tsx" and every
// "Design<Name>.tsx", as embedded and sorted: a new file joins by being there.
func DesignComponentFiles() ([]string, error) {
	entries, err := content.ReadDir("sources/design")
	if err != nil {
		return nil, err
	}
	var names []string
	for _, e := range entries {
		if strings.HasPrefix(e.Name(), "Design") && strings.HasSuffix(e.Name(), ".tsx") {
			names = append(names, e.Name())
		}
	}
	return names, nil
}

// DesignCheckSource is design-check.mjs, the module's check for raw look values.
func DesignCheckSource() ([]byte, error) { return DesignSource("design-check.mjs") }
