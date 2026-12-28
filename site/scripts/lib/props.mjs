// Props of every exported React component of the design module, read from the TypeScript source
// with TypeScript 7's API (`typescript/sync`: the checker runs in the native compiler, a child
// process; `typescript/ast`: the syntax tree on this side). Own props carry their type as written,
// optional flag, default (from the destructuring) and JSDoc; props that come from React's DOM
// attribute types are summed up as "native <x> attributes".
import { API, JsxEmit, ModuleKind, ModuleResolutionKind, ScriptTarget, SymbolFlags, TypeFormatFlags } from 'typescript/sync';
import {
  isArrowFunction, isBlock, isFunctionDeclaration, isFunctionExpression, isInterfaceDeclaration, isObjectBindingPattern,
  isPropertyDeclaration, isPropertySignatureDeclaration, isTypeAliasDeclaration, isVariableDeclaration, isVariableStatement,
} from 'typescript/ast';
import { basename } from 'node:path';

const NATIVE = /^(\w*?)HTMLAttributes$|^AriaAttributes$|^DOMAttributes$/;

function isComponentName(name) {
  return /^[A-Z]/.test(name);
}

/** The syntax node a symbol is declared at (its value declaration, else the first one). Symbols
 *  carry handles; the node comes from the program's source file. */
function declarationOf(symbol) {
  return (symbol.valueDeclaration ?? symbol.declarations[0])?.resolve();
}

/** The props parameter of a component symbol: { type, declaration } or null. */
function propsOf(checker, symbol, decl) {
  const type = checker.getTypeOfSymbolAtLocation(symbol, decl);
  const sigs = type.getCallSignatures();
  if (!sigs.length) return null;
  const sig = sigs[0];
  const ret = checker.getReturnTypeOfSignature(sig);
  const retText = checker.typeToString(ret);
  if (!/ReactNode|Element|ReactElement|null/.test(retText)) return null;
  const param = sig.getParameters()[0];
  if (!param) return { type: null, params: sig.getParameters() };
  const pdecl = param.valueDeclaration?.resolve() ?? decl;
  return { type: checker.getTypeOfSymbolAtLocation(param, pdecl), param, sig };
}

/** Defaults from `function X({ a = 1, b = 'x' })` or `forwardRef(function X({ … }, ref))`. */
function defaultsOf(decl) {
  const out = {};
  let fn = decl;
  if (isVariableDeclaration(decl) && decl.initializer) {
    // forwardRef(function X(...)) or memo(...)
    const find = (node) => {
      if (isFunctionExpression(node) || isArrowFunction(node)) return node;
      return node.forEachChild(find);
    };
    fn = find(decl.initializer) ?? decl;
  }
  const param = fn.parameters?.[0];
  if (!param) return out;
  if (isObjectBindingPattern(param.name)) {
    for (const el of param.name.elements) {
      if (!el.initializer) continue;
      const key = (el.propertyName ?? el.name).getText();
      out[key] = el.initializer.getText();
    }
  }
  // `const { a = 1 } = props` inside the body
  if (fn.body && isBlock(fn.body)) {
    for (const st of fn.body.statements) {
      if (!isVariableStatement(st)) continue;
      for (const d of st.declarationList.declarations) {
        if (!isObjectBindingPattern(d.name) || !d.initializer || d.initializer.getText() !== param.name.getText()) continue;
        for (const el of d.name.elements) {
          if (!el.initializer) continue;
          out[(el.propertyName ?? el.name).getText()] = el.initializer.getText();
        }
      }
    }
  }
  return out;
}

function docOf(checker, symbol) {
  return symbol.getDocumentationComment(checker).replace(/\s+/g, ' ').trim();
}

function typeTextOf(checker, prop, decl) {
  if (decl && (isPropertySignatureDeclaration(decl) || isPropertyDeclaration(decl)) && decl.type) {
    return decl.type.getText().replace(/\s+/g, ' ');
  }
  return checker.typeToString(checker.getTypeOfSymbolAtLocation(prop, decl), undefined, TypeFormatFlags.NoTruncation);
}

/** All properties of a props type; unions merged: `symbols` holds the prop of each member that has
 *  it, and a prop missing or optional in one member is optional. */
function propertiesOf(checker, type) {
  if (type.isUnionType()) {
    const all = new Map();
    const members = type.getTypes();
    for (const member of members) {
      for (const p of checker.getPropertiesOfType(checker.getApparentType(member))) {
        const entry = all.get(p.name) ?? { symbols: [] };
        entry.symbols.push(p);
        all.set(p.name, entry);
      }
    }
    return [...all.values()].map(({ symbols }) => ({ symbol: symbols[0], symbols, forceOptional: symbols.length < members.length || symbols.some((s) => (s.flags & SymbolFlags.Optional) !== 0) }));
  }
  return checker.getPropertiesOfType(checker.getApparentType(type)).map((symbol) => ({ symbol, symbols: [symbol], forceOptional: false }));
}

/** The prop's type as written; with other types in other members of a union ({ kind: 'switch' … } |
 *  { kind: 'link' … }) all of them, so the docs and check_snippet know every value. */
function typesOf(checker, symbols) {
  const texts = [...new Set(symbols.map((s) => typeTextOf(checker, s, declarationOf(s))))];
  // `href?: never` in a member only says that the prop is not for it
  const real = texts.filter((t) => t !== 'never');
  if (real.length < 2) return real[0] ?? texts[0];
  return real.map((t) => (t.includes('=>') ? `(${t})` : t)).join(' | ');
}

/**
 * Extracts components from `files` (absolute paths). `sourceOf(file)` maps a file to the path
 * shown to readers (the registry source). Returns { [Component]: { name, file, kind, props,
 * native, description } }.
 */
export function extractProps(files, sourceOf = (f) => basename(f)) {
  const api = new API();
  try {
    return extract(api, files, sourceOf);
  } finally {
    api.close();
  }
}

function extract(api, files, sourceOf) {
  const compilerOptions = {
    jsx: JsxEmit.ReactJSX, strict: true, target: ScriptTarget.ES2022, module: ModuleKind.ESNext,
    moduleResolution: ModuleResolutionKind.Bundler, allowImportingTsExtensions: true, noEmit: true, skipLibCheck: true,
  };
  const [{ program, checker }] = api.createSnapshot({ createPrograms: [{ rootFiles: files, compilerOptions }] }).getProjects();
  const result = {};
  for (const file of files) {
    const sf = program.getSourceFile(file);
    if (!sf) throw new Error(`props: cannot read ${file}`);
    const moduleSymbol = checker.getSymbolOfSourceFile(file);
    if (!moduleSymbol) continue;
    for (const exp of checker.getExportsOfModule(moduleSymbol)) {
      const name = exp.name;
      if (!isComponentName(name)) continue;
      const decl = exp.valueDeclaration?.resolve();
      if (!decl || !(isFunctionDeclaration(decl) || isVariableDeclaration(decl))) continue;
      const found = propsOf(checker, exp, decl);
      if (!found) continue;
      const defaults = defaultsOf(decl);
      const props = [];
      const native = new Set();
      if (found.type) {
        for (const { symbol: prop, symbols, forceOptional } of propertiesOf(checker, found.type)) {
          const pdecl = declarationOf(prop);
          const declFile = pdecl?.getSourceFile().fileName ?? '';
          if (declFile.includes('node_modules')) {
            const parent = pdecl?.parent;
            const owner = parent && (isInterfaceDeclaration(parent) || isTypeAliasDeclaration(parent)) ? parent.name.getText() : 'DOM';
            if (prop.name === 'key' || prop.name === 'ref') continue;
            const m = NATIVE.exec(owner);
            native.add(m ? (m[1] || owner) : owner);
            continue;
          }
          const optional = forceOptional || (prop.flags & SymbolFlags.Optional) !== 0;
          props.push({
            name: prop.name,
            type: typesOf(checker, symbols),
            required: !optional,
            default: defaults[prop.name] ?? null,
            description: symbols.map((s) => docOf(checker, s)).find(Boolean) ?? '',
            // A prop the module retired: a @deprecated tag, or a comment that says it no longer does anything
            ...(prop.getJsDocTags(checker).some((t) => t.name === 'deprecated') || /^No longer (changes|does) anything\b/.test(docOf(checker, prop)) ? { deprecated: true } : {}),
          });
        }
      }
      // Required first, then in source order
      props.sort((a, b) => Number(b.required) - Number(a.required));
      const description = docOf(checker, exp) || (isVariableDeclaration(decl) ? docOf(checker, checker.getSymbolAtLocation(decl.name) ?? exp) : '');
      result[name] = {
        name,
        source: sourceOf(file),
        line: sf.getLineAndCharacterOfPosition(decl.getStart()).line + 1,
        description,
        generic: isFunctionDeclaration(decl) && !!decl.typeParameters?.length,
        props,
        native: [...native].filter((n) => n !== 'DOM' && n !== 'Aria' && n !== 'AriaAttributes' && n !== 'DOMAttributes').sort(),
      };
    }
  }
  return result;
}
