package frontendregistry

import "path"

// DesignSource is the registry source sources/design/<name> of the module `design` as embedded
// (design-check.mjs, tokens.css, Design.tsx …), for tools that run or read the module's own files
// instead of a copy.
func DesignSource(name string) ([]byte, error) {
	return content.ReadFile(path.Join("sources/design", path.Clean("/" + name)[1:]))
}

// DesignCheckSource is design-check.mjs, the module's check for raw look values.
func DesignCheckSource() ([]byte, error) { return DesignSource("design-check.mjs") }
