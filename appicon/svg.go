package appicon

import (
	"bytes"
	"encoding/xml"
	"errors"
	"io"
	"regexp"
	"strings"
)

const (
	svgNS   = "http://www.w3.org/2000/svg"
	xlinkNS = "http://www.w3.org/1999/xlink"
)

// Elements an icon may keep: shapes, groups, gradients, clips and masks, text. No script,
// foreignObject, image, a, style, animation or filter (filters can load and are slow).
var svgElements = map[string]bool{
	"svg": true, "g": true, "path": true, "rect": true, "circle": true, "ellipse": true, "line": true,
	"polyline": true, "polygon": true, "defs": true, "linearGradient": true, "radialGradient": true,
	"stop": true, "clipPath": true, "mask": true, "title": true, "desc": true, "use": true,
	"symbol": true, "text": true, "tspan": true,
}

// Attributes an icon may keep: geometry and presentation. No event handlers, no external
// references (href only to "#id").
var svgAttributes = map[string]bool{
	"id": true, "class": true, "d": true, "x": true, "y": true, "x1": true, "y1": true, "x2": true, "y2": true,
	"cx": true, "cy": true, "r": true, "rx": true, "ry": true, "fx": true, "fy": true, "fr": true, "dx": true, "dy": true,
	"width": true, "height": true, "viewBox": true, "preserveAspectRatio": true, "points": true,
	"fill": true, "fill-opacity": true, "fill-rule": true, "clip-rule": true, "stroke": true, "stroke-width": true,
	"stroke-linecap": true, "stroke-linejoin": true, "stroke-miterlimit": true, "stroke-dasharray": true,
	"stroke-dashoffset": true, "stroke-opacity": true, "opacity": true, "transform": true, "gradientUnits": true,
	"gradientTransform": true, "spreadMethod": true, "offset": true, "stop-color": true, "stop-opacity": true,
	"clip-path": true, "mask": true, "maskUnits": true, "maskContentUnits": true, "clipPathUnits": true,
	"href": true, "font-size": true, "font-family": true, "font-weight": true, "text-anchor": true,
	"dominant-baseline": true, "letter-spacing": true, "display": true, "visibility": true, "color": true,
	"style": true, "version": true, "paint-order": true, "vector-effect": true, "shape-rendering": true,
}

var (
	// url(…) only to a fragment of the same picture
	foreignURL = regexp.MustCompile(`(?i)url\s*\(\s*['"]?\s*[^#'"\s)]`)
	// what never belongs in an icon's value
	badValue = regexp.MustCompile(`(?i)javascript:|data:|expression\s*\(|@import|\\|<|&`)
	// a style attribute: declarations only
	styleValue = regexp.MustCompile(`^[\w\s#%.,:;()\-+/'"!]*$`)
)

func safeValue(name, value string) bool {
	if len(value) > 64<<10 || badValue.MatchString(value) || foreignURL.MatchString(value) {
		return false
	}
	switch name {
	case "href":
		return strings.HasPrefix(value, "#") && !strings.ContainsAny(value, " \t\n")
	case "style":
		return styleValue.MatchString(value)
	}
	return true
}

// Sanitize rebuilds an SVG from the allowlists: the root must be <svg>; other elements are
// dropped with their content, other attributes dropped; a DOCTYPE (entities) is refused. The
// result is plain SVG in the SVG namespace (xlink:href becomes href).
func Sanitize(body []byte) ([]byte, error) {
	d := xml.NewDecoder(bytes.NewReader(body))
	d.Strict = true
	var out bytes.Buffer
	depth, skip, count := 0, 0, 0
	root := false
	for {
		tok, err := d.Token()
		if errors.Is(err, io.EOF) {
			break
		}
		if err != nil {
			return nil, err
		}
		switch t := tok.(type) {
		case xml.Directive:
			return nil, errors.New("appicon: an SVG with a DOCTYPE")
		case xml.StartElement:
			depth++
			count++
			if depth > 64 || count > 5000 {
				return nil, errors.New("appicon: SVG too deep or too large")
			}
			if depth == 1 {
				if root {
					return nil, errors.New("appicon: more than one root")
				}
				if t.Name.Local != "svg" || (t.Name.Space != svgNS && t.Name.Space != "") {
					return nil, errors.New("appicon: not an SVG")
				}
				root = true
			}
			if skip > 0 || !svgElements[t.Name.Local] || (t.Name.Space != svgNS && t.Name.Space != "") {
				skip++
				continue
			}
			out.WriteByte('<')
			out.WriteString(t.Name.Local)
			if depth == 1 {
				out.WriteString(` xmlns="` + svgNS + `"`)
			}
			seen := map[string]bool{}
			for _, a := range t.Attr {
				name := a.Name.Local
				switch {
				case a.Name.Space == xlinkNS && name == "href":
				case a.Name.Space != "":
					continue // xmlns:*, foreign namespaces
				}
				if !svgAttributes[name] || seen[name] || !safeValue(name, a.Value) {
					continue
				}
				seen[name] = true
				out.WriteByte(' ')
				out.WriteString(name)
				out.WriteString(`="`)
				_ = xml.EscapeText(&out, []byte(a.Value))
				out.WriteByte('"')
			}
			out.WriteByte('>')
		case xml.EndElement:
			depth--
			if skip > 0 {
				skip--
				continue
			}
			out.WriteString("</" + t.Name.Local + ">")
		case xml.CharData:
			if depth > 0 && skip == 0 {
				_ = xml.EscapeText(&out, t)
			}
		}
	}
	if !root || depth != 0 {
		return nil, errors.New("appicon: not an SVG")
	}
	return out.Bytes(), nil
}
