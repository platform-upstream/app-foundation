//go:build ignore

// nameguard: no platform or personal names in the repository, without naming them here.
//
// ci/private-words.sha256 holds salted SHA-256 hashes instead of the words, so this public
// repository does not publish what it keeps out. Each hash is of salt, mode and the lowercased
// word; mode "sub" matches the word anywhere (also inside a longer word or across dots and @),
// mode "word" only as a whole word. The salt stops a lookup in ready-made hash tables, not a
// brute-force guess: a short name is cheap to find by trying candidates. The hashes hide the words
// from a reader, they are no secret.
//
//	go run ci/nameguard.go [pathspec...]   check the tracked files (git ls-files), exit 1 on a hit
//	go run ci/nameguard.go -files f...     check the given files
//	go run ci/nameguard.go -hash           hashes for "sub:<word>" or "word:<word>" lines on stdin
//
// A hit names file and line and the first 12 hex digits of the word's hash, never the word.
package main

import (
	"bufio"
	"bytes"
	"crypto/sha256"
	"encoding/hex"
	"flag"
	"fmt"
	"os"
	"os/exec"
	"strings"
	"unicode"
	"unicode/utf8"
)

const (
	salt = "app-foundation/nameguard/v1/6f1c0e9a4b27d853"
	// Lengths (in letters) of the substrings tried for "sub" words; every "sub" word must fit.
	minSub, maxSub = 3, 24
)

var folds = strings.NewReplacer("ä", "ae", "ö", "oe", "ü", "ue", "ß", "ss", "é", "e", "è", "e", "à", "a")

func hash(mode, word string) [32]byte {
	return sha256.Sum256([]byte(salt + "\x00" + mode + "\x00" + word))
}

type guard struct {
	list map[[32]byte]bool
	seen map[string][][32]byte // token -> hashes it contains (cache across files)
}

// hits returns the listed hashes found in one line.
func (g *guard) hits(line string) [][32]byte {
	lower := strings.ToLower(line)
	variants := []string{lower}
	if f := folds.Replace(lower); f != lower {
		variants = append(variants, f)
	}
	found := map[[32]byte]bool{}
	for _, v := range variants {
		for _, tok := range strings.FieldsFunc(v, unicode.IsSpace) {
			for _, h := range g.token("sub", tok) {
				found[h] = true
			}
		}
		// Whole words, by the Unicode and by the ASCII idea of a word character.
		for _, isWord := range []func(rune) bool{
			func(r rune) bool { return unicode.IsLetter(r) || unicode.IsDigit(r) || r == '_' },
			func(r rune) bool { return r < utf8.RuneSelf && (r == '_' || unicode.IsLetter(r) || unicode.IsDigit(r)) },
		} {
			for _, w := range strings.FieldsFunc(v, func(r rune) bool { return !isWord(r) }) {
				for _, h := range g.token("word", w) {
					found[h] = true
				}
			}
		}
	}
	out := make([][32]byte, 0, len(found))
	for h := range found {
		out = append(out, h)
	}
	return out
}

func (g *guard) token(mode, tok string) [][32]byte {
	key := mode + "\x00" + tok
	if hs, ok := g.seen[key]; ok {
		return hs
	}
	var hs [][32]byte
	if mode == "word" {
		if h := hash(mode, tok); g.list[h] {
			hs = append(hs, h)
		}
	} else {
		r := []rune(tok)
		for i := range r {
			for n := minSub; n <= maxSub && i+n <= len(r); n++ {
				if h := hash(mode, string(r[i:i+n])); g.list[h] {
					hs = append(hs, h)
				}
			}
		}
	}
	g.seen[key] = hs
	return hs
}

func (g *guard) file(path string) (int, error) {
	fi, err := os.Lstat(path)
	if err != nil {
		if os.IsNotExist(err) { // deleted in the work tree, git grep skips it too
			return 0, nil
		}
		return 0, err
	}
	var data []byte
	switch {
	case fi.Mode()&os.ModeSymlink != 0:
		t, err := os.Readlink(path)
		if err != nil {
			return 0, err
		}
		data = []byte(t)
	case fi.Mode().IsRegular():
		if data, err = os.ReadFile(path); err != nil {
			return 0, err
		}
	default: // submodule
		return 0, nil
	}
	n := 0
	for i, line := range bytes.Split(data, []byte("\n")) {
		for _, h := range g.hits(string(line)) {
			fmt.Printf("%s:%d: privates Wort (Hash %s)\n", path, i+1, hex.EncodeToString(h[:])[:12])
			n++
		}
	}
	return n, nil
}

func main() {
	files := flag.Bool("files", false, "check the files given as arguments, not the tracked files")
	hashMode := flag.Bool("hash", false, `print the hash of each "sub:<word>" or "word:<word>" line on stdin`)
	listPath := flag.String("list", "ci/private-words.sha256", "file with the hashes")
	flag.Parse()

	if *hashMode {
		sc := bufio.NewScanner(os.Stdin)
		for sc.Scan() {
			mode, word, ok := strings.Cut(strings.TrimSpace(sc.Text()), ":")
			word = strings.ToLower(word)
			n := utf8.RuneCountInString(word)
			if !ok || (mode != "sub" && mode != "word") || (mode == "sub" && (n < minSub || n > maxSub)) || strings.ContainsFunc(word, unicode.IsSpace) {
				fmt.Fprintln(os.Stderr, "nameguard: a line must be sub:<word> or word:<word>, no spaces, sub words 3 to 24 letters")
				os.Exit(2)
			}
			h := hash(mode, word)
			fmt.Println(hex.EncodeToString(h[:]))
		}
		return
	}

	raw, err := os.ReadFile(*listPath)
	if err != nil {
		fmt.Fprintln(os.Stderr, "nameguard:", err)
		os.Exit(2)
	}
	g := &guard{list: map[[32]byte]bool{}, seen: map[string][][32]byte{}}
	for _, l := range strings.Split(string(raw), "\n") {
		l = strings.TrimSpace(l)
		if l == "" || strings.HasPrefix(l, "#") {
			continue
		}
		b, err := hex.DecodeString(l)
		if err != nil || len(b) != 32 {
			fmt.Fprintf(os.Stderr, "nameguard: %s: not a SHA-256 hash: %q\n", *listPath, l)
			os.Exit(2)
		}
		g.list[[32]byte(b)] = true
	}

	paths := flag.Args()
	if !*files {
		out, err := exec.Command("git", append([]string{"ls-files", "-z", "--"}, paths...)...).Output()
		if err != nil {
			fmt.Fprintln(os.Stderr, "nameguard: git ls-files:", err)
			os.Exit(2)
		}
		paths = strings.Split(strings.TrimRight(string(out), "\x00"), "\x00")
	}
	total := 0
	for _, p := range paths {
		if p == "" {
			continue
		}
		n, err := g.file(p)
		if err != nil {
			fmt.Fprintln(os.Stderr, "nameguard:", err)
			os.Exit(2)
		}
		total += n
	}
	if total > 0 {
		os.Exit(1)
	}
}
