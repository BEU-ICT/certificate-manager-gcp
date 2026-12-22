import type { TFunction } from 'i18next';
import i18n from '@/i18n';

/**
 * The API writes `details[].message` in English (validator findings, fit problems, zod issues).
 * Each rule recognises one of those texts and names its `admin:serverMessages.*` key; named groups
 * become the interpolation values. The first match wins, so specific texts come before general ones.
 * `server-messages.test.ts` fails when a text changes in the API without its rule.
 */
export const RULES: readonly (readonly [pattern: RegExp, key: string])[] = [
  [
    /^Text needs (?<lines>\d+) lines at the minimum size (?<size>[\d.]+) pt but the field allows (?<max>\d+)$/u,
    'textDoesNotFit',
  ],
  [
    /^QR_TOO_SMALL: QR modules would be (?<size>[\d.]+) pt, the minimum is (?<min>[\d.]+) pt \(0\.4 mm\); increase qr\.size$/u,
    'qrTooSmall',
  ],
  [
    /^Aspect ratio differs by more than 3%: viewBox (?<box>\S+) vs page (?<page>\S+) pt \((?<diff>[\d.]+)% off\)$/u,
    'viewBoxMismatch',
  ],
  [
    /^Aspect ratio differs by 1-3%: viewBox (?<box>\S+) vs page (?<page>\S+) pt \((?<diff>[\d.]+)% off\)$/u,
    'viewBoxAspect',
  ],
  [/^File is not valid UTF-8 text$/u, 'svgNotUtf8'],
  [/^DOCTYPE and ENTITY declarations are not allowed/u, 'svgDoctype'],
  [/^Backslash escapes in (?<where>.+) are not allowed$/u, 'svgCssEscape'],
  [/^CSS image functions in (?<where>.+) are not allowed$/u, 'svgCssImage'],
  [/^CSS @import in (?<where>.+) is not allowed$/u, 'svgCssImport'],
  [/^Unterminated url\( in (?<where>.+)$/u, 'svgUrlUnterminated'],
  [
    /^url\(\.\.\.\) in (?<where>.+) must point to an in-document #id or a data:image\/png\|jpeg URI$/u,
    'svgUrlExternal',
  ],
  [
    /^(?<element><use>|href) must point to an in-document #id or a data:image\/png\|jpeg URI$/u,
    'svgHrefExternal',
  ],
  [/^SVG nesting depth or element count exceeds the limit$/u, 'svgTooComplex'],
  [/^An element has too many attributes$/u, 'svgTooManyAttributes'],
  [/^The root element must be <svg> in the SVG namespace$/u, 'svgRoot'],
  [/^The root <svg> needs a valid viewBox=/u, 'svgNoViewBox'],
  [/^<script> elements are not allowed$/u, 'svgScript'],
  [/^<foreignObject> is not allowed$/u, 'svgForeignObject'],
  [
    /^Contains <text> elements; fonts are not embedded in SVG, convert text to outlines$/u,
    'svgText',
  ],
  [/^xml:base is not allowed$/u, 'svgXmlBase'],
  [/^Event-handler attribute "(?<name>.*)" is not allowed$/u, 'svgEventHandler'],
  [/^Animating href is not allowed$/u, 'svgAnimateHref'],
  [
    /^Processing instructions \(e\.g\. xml-stylesheet\) are not allowed$/u,
    'svgProcessingInstruction',
  ],
  [/^Not well-formed XML: (?<reason>.+)$/u, 'svgNotXml'],
  [/^attribute "(?<name>.*)"$/u, 'whereAttribute'],
  [/^<style>$/u, 'whereStyle'],
  [/^Undefined or malformed entity reference$/u, 'xmlEntity'],
  [/^Character reference to a control character$/u, 'xmlControlCharacter'],
  [/^Invalid character reference$/u, 'xmlCharacterReference'],
  [/^Invalid name$/u, 'xmlName'],
  [/^Invalid qualified name$/u, 'xmlQualifiedName'],
  [/^Text outside the root element$/u, 'xmlTextOutsideRoot'],
  [/^Unexpected "\]\]>"$/u, 'xmlCdataEnd'],
  [/^Malformed comment$/u, 'xmlComment'],
  [/^"--" is not allowed inside a comment$/u, 'xmlCommentDashes'],
  [/^Bad CDATA section$/u, 'xmlCdata'],
  [/^Unterminated processing instruction$/u, 'xmlInstruction'],
  [/^XML declaration must be at the start$/u, 'xmlDeclarationPosition'],
  [/^XML declaration too long$/u, 'xmlDeclarationLength'],
  [/^Only UTF-8 is supported$/u, 'xmlEncoding'],
  [/^Unsupported markup declaration$/u, 'xmlMarkup'],
  [/^Mismatched closing tag$/u, 'xmlClosingTag'],
  [/^More than one root element$/u, 'xmlRoots'],
  [/^Malformed tag$/u, 'xmlTag'],
  [/^Attribute without value$/u, 'xmlAttributeValue'],
  [/^Unquoted attribute value$/u, 'xmlAttributeUnquoted'],
  [/^Unterminated attribute value$/u, 'xmlAttributeUnterminated'],
  [/^"<" in attribute value$/u, 'xmlAttributeLessThan'],
  [/^Duplicate attribute$/u, 'xmlAttributeDuplicate'],
  [/^Undeclared prefix$/u, 'xmlPrefix'],
  [/^Unclosed element$/u, 'xmlUnclosed'],
  [/^No root element$/u, 'xmlNoRoot'],
  [/^Package has (?<files>\d+) files; at most (?<max>\d+)$/u, 'tooManyFiles'],
  [/^Package is (?<size>[\d.]+) MB; at most (?<max>[\d.]+) MB$/u, 'packageTooLarge'],
  [/^Background is (?<size>[\d.]+) MB; at most (?<max>[\d.]+) MB$/u, 'backgroundTooLarge'],
  [/^Image is (?<size>[\d.]+) MB; at most (?<max>[\d.]+) MB$/u, 'imageTooLarge'],
  [/^Font is (?<size>[\d.]+) MB; at most (?<max>[\d.]+) MB$/u, 'fontTooLarge'],
  [/^File name contains control characters$/u, 'nameControlCharacters'],
  [/^Differs only in case from "(?<name>.*)"$/u, 'nameDuplicateCase'],
  [/^A file part needs a filename holding its relative path$/u, 'nameMissing'],
  [/^config\.json is reserved; send the config as the "config" part$/u, 'nameReserved'],
  [/^The same path was uploaded more than once$/u, 'nameDuplicate'],
  [/^Path must not be empty$/u, 'pathEmpty'],
  [/^Path must be at most (?<max>\d+) characters$/u, 'pathTooLong'],
  [/^Path must not contain backslashes$/u, 'pathBackslash'],
  [/^Path must be relative \(no leading slash\)$/u, 'pathAbsolute'],
  [/^Path may only contain /u, 'pathCharacters'],
  [/^Path must be normalised /u, 'pathNormalised'],
  [/^File "(?<file>.*)" is not part of the package$/u, 'fileNotFound'],
  [/^File is not referenced by config\.json$/u, 'fileUnreferenced'],
  [
    /^Must be background\.svg, fonts\/<name>\.ttf, fonts\/LICENSE\*\.txt, fonts\/OFL\*\.txt or assets\/<name>\.png\|jpg\|jpeg$/u,
    'layout',
  ],
  [/^Must be assets\/<name>\.png, \.jpg or \.jpeg$/u, 'mustBeAsset'],
  [/^Must be an \.svg file$/u, 'mustBeSvg'],
  [/^Must be fonts\/<file>\.ttf$/u, 'mustBeFont'],
  [/^File is neither a PNG nor a JPEG image /u, 'imageNotImage'],
  [/^Extension says (?<expected>\S+) but the content is (?<actual>\S+)$/u, 'imageTypeMismatch'],
  [/^Image header is truncated or invalid$/u, 'imageHeader'],
  [/^Image is (?<size>\d+x\d+) px; at most (?<max>\d+) px per side$/u, 'imageDimensions'],
  [
    /^About (?<dpi>\d+) DPI at the printed width of (?<width>[\d.]+) pt; at least (?<min>\d+) recommended$/u,
    'imageLowResolution',
  ],
  [
    /^About (?<dpi>\d+) DPI at the printed width of (?<width>[\d.]+) pt; above (?<max>\d+) only bloats the file$/u,
    'imageHighResolution',
  ],
  [/^File is too small to be a font$/u, 'fontTooSmall'],
  [/^Not a TrueType\/OpenType font \(bad signature\)$/u, 'fontSignature'],
  [/^Font collections \(\.ttc\) are not supported$/u, 'fontCollection'],
  [/^Font has no glyphs$/u, 'fontNoGlyphs'],
  [/^Font could not be parsed$/u, 'fontUnreadable'],
  [/^Font "(?<font>.*?)" lacks glyphs for: (?<glyphs>.+)$/u, 'fontMissingGlyphs'],
  [/^Font "(?<font>.*?)" lacks (?<missing>\d+) basic Cyrillic glyphs$/u, 'fontNoCyrillic'],
  [/^Font "(?<font>.*)" is not defined in fonts$/u, 'fontNotDefined'],
  [/^Font names match (?<pattern>.+)$/u, 'fontName'],
  [/^At most (?<max>\d+) fonts$/u, 'fontCount'],
  [/^Unknown format(?<format> ".*")?; expected one of (?<options>.+)$/u, 'formatUnknown'],
  [
    /^Format "(?<format>.*)" does not apply to (?<field>\w+); \w+ accepts (?<options>.+)$/u,
    'formatNotApplicable',
  ],
  [/^Must be a #RRGGBB color$/u, 'color'],
  [/^minSize must not exceed size$/u, 'minSize'],
  [/^TEMPLATE_INVALID: engine not supported yet$/u, 'engineUnsupported'],
  [/^Must be "svg-pdf"$/u, 'engine'],
  [/^Box right edge (?<edge>[\d.]+) pt exceeds the page width (?<page>[\d.]+) pt$/u, 'boxRight'],
  [
    /^Box bottom edge (?<edge>[\d.]+) pt \(maxLines x size x lineHeight = (?<height>[\d.]+) pt\) exceeds the page height (?<page>[\d.]+) pt$/u,
    'boxBottom',
  ],
  [/^QR right edge (?<edge>[\d.]+) pt exceeds the page width (?<page>[\d.]+) pt$/u, 'qrRight'],
  [/^QR bottom edge (?<edge>[\d.]+) pt exceeds the page height (?<page>[\d.]+) pt$/u, 'qrBottom'],
  [
    /^Overlaps (?<other>\S+) by (?<width>[\d.]+) pt x (?<height>[\d.]+) pt; move one box or set allowOverlap: true on a field$/u,
    'overlap',
  ],
  [
    /^Overlaps (?<other>\S+) by (?<width>[\d.]+) pt x (?<height>[\d.]+) pt \(allowed by allowOverlap\)$/u,
    'overlapAllowed',
  ],
  [/^Required$/u, 'required'],
  [/^Unknown property$/u, 'unknownProperty'],
  [/^Required: no subject on the item or the request$/u, 'subjectRequired'],
  [/^Must be (?<min>\d+) to (?<max>\d+) characters$/u, 'textLength'],
  [/^At most (?<max>\d+) skills$/u, 'skillCount'],
  [/^Between (?<min>\d+) and (?<max>\d+) items are required$/u, 'itemCount'],
  [/^Invalid (?:date|ISO date|ISO datetime)$/u, 'dateInvalid'],
  [/^Must not be more than 5 minutes in the future$/u, 'dateFuture'],
  [/^Invalid email address$/u, 'email'],
  [/^Invalid identifier$/u, 'identifier'],
  [/^Invalid template reference$/u, 'templateReference'],
  [/^Unknown template$/u, 'templateUnknown'],
  [/^Template belongs to another organization$/u, 'templateOrganization'],
  [/^Template belongs to another event$/u, 'templateEvent'],
  [/^Template is for another certificate type$/u, 'templateType'],
  [/^Event belongs to another organization$/u, 'eventOrganization'],
  [/^Invalid input: expected (?<expected>\w+), received (?<received>\w+)$/u, 'expectedType'],
  [/^Invalid input: expected (?<expected>.+)$/u, 'expectedValue'],
  [/^Invalid option: expected one of (?<options>.+)$/u, 'expectedOption'],
  [/^Invalid discriminator value\. Expected (?<options>.+)$/u, 'expectedDiscriminator'],
  [/^Too (?:small|big): expected string to have (?<limit>[<>]=?\d+) characters$/u, 'lengthRange'],
  [/^Too (?:small|big): expected \w+ to have (?<limit>[<>]=?\d+) \w+$/u, 'countRange'],
  [/^Too small: expected \w+ to be (?<limit>>=?\S+)$/u, 'tooSmall'],
  [/^Too big: expected \w+ to be (?<limit><=?\S+)$/u, 'tooBig'],
  [/^Invalid (?:input|value)$/u, 'invalid'],
  [/^Invalid string: must match pattern (?<pattern>.+)$/u, 'pattern'],
];

/** Values that are server texts themselves, e.g. the XML problem inside `SVG_NOT_XML`. */
const NESTED = new Set(['where', 'reason']);

/** Values that are measurements, e.g. `595.28`, `841.89x595.28` or `>=0.5`. */
const MEASUREMENTS = new Set([
  'size',
  'min',
  'max',
  'diff',
  'box',
  'page',
  'edge',
  'width',
  'height',
  'limit',
]);

/** The API writes a decimal point; Azerbaijani uses a comma. The digits stay as the API wrote them. */
function localizeDecimals(value: string): string {
  return i18n.language === 'az' ? value.replace(/(\d)\.(?=\d)/g, '$1,') : value;
}

function localizeValue(t: TFunction, name: string, value: string): string {
  if (NESTED.has(name)) return serverMessage(t, value);
  return MEASUREMENTS.has(name) ? localizeDecimals(value) : value;
}

/**
 * Localized text of an API `details[].message`. A text without a rule becomes a general sentence in
 * Azerbaijani and stays as written in English. Call it while rendering, not when the error
 * arrives, so the text follows the language switcher.
 */
export function serverMessage(t: TFunction, message: string): string {
  for (const [pattern, key] of RULES) {
    const match = pattern.exec(message);
    if (!match) continue;
    const values = Object.fromEntries(
      Object.entries(match.groups ?? {}).map(([name, value = '']) => [
        name,
        localizeValue(t, name, value),
      ]),
    );
    return t(`admin:serverMessages.${key}`, values);
  }
  return t('admin:serverMessages.unknown', { message });
}
