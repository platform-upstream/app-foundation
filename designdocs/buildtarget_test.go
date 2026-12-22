package designdocs

import (
	"os"
	"path/filepath"
	"regexp"
	"testing"
)

// The build target stands in the docs an app copies from and in the two configs built here. One
// list everywhere: below firefox128 a bundler may rewrite what tokens.css and components.css need.
func TestBuildTarget(t *testing.T) {
	const want = "['safari17.5', 'chrome123', 'firefox128']"
	target := regexp.MustCompile(`\['safari[\d.]+'[^\]]*\]`)
	for path, atLeast := range map[string]int{
		"docs/design-language.md":                    1,
		"examples/design-lab/vite.config.ts":         1,
		"frontendregistry/sources/design/README.md":  1,
		"site/content/pages/getting-started/apps.md": 2,
		"site/vite.config.ts":                        2,
	} {
		data, err := os.ReadFile(filepath.Join("..", filepath.FromSlash(path)))
		if err != nil {
			t.Fatal(err)
		}
		found := target.FindAllString(string(data), -1)
		if len(found) < atLeast {
			t.Errorf("%s: %d build targets, want at least %d", path, len(found), atLeast)
		}
		for _, f := range found {
			if f != want {
				t.Errorf("%s: build target %s, want %s", path, f, want)
			}
		}
	}
}
