// ---------------------------------------------------------------------------
// The kinds of a refused literal (harness/literals LIT-01, LIT-02, LIT-13,
// LIT-14): what the classifier calls a literal it does not pass, and what the
// literals contract may give a home (LIT-27). The classifier
// (./literal.detect.mjs) returns one of these for every literal it refuses.
// ---------------------------------------------------------------------------

export const LITERAL_KIND = Object.freeze({
  ARRAY_ELEMENT: 'array-element',
  CALL_ARGUMENT: 'call-argument',
  CLASS_STRING: 'class-string',
  COMPARISON: 'comparison',
  CONDITIONAL_OR_CONCAT: 'conditional-or-concat',
  COPY: 'copy',
  CSS_VALUE: 'css-value',
  DEFAULT_VALUE: 'default-value',
  ELEMENT_ACCESS_KEY: 'element-access-key',
  ENV_VAR_OR_CAPS_KEY: 'env-var-or-caps-key',
  ERROR_CODE: 'error-code',
  ERROR_MESSAGE: 'error-message',
  EVENT_NAME: 'event-name',
  HTTP_HEADER_OR_METHOD: 'http-header-or-method',
  I18N_KEY_UNTYPED: 'i18n-key-untyped',
  JSX_PROP: 'jsx-prop',
  JSX_TEXT: 'jsx-text',
  LOCAL_CONST: 'local-const',
  LOG_MESSAGE: 'log-message',
  NUMBER: 'number',
  OBJECT_VALUE: 'object-value',
  OTHER: 'other',
  QUOTED_KEY: 'quoted-key',
  RAW_COLOUR: 'raw-colour',
  RETURN_VALUE: 'return-value',
  ROUTE_PATH: 'route-path',
  RUNTIME_VALUE_IN_TYPE_FILE: 'runtime-value-in-type-file',
  SEPARATOR: 'separator',
  STORAGE_KEY: 'storage-key',
  SWITCH_CASE: 'switch-case',
  TAGGED_TEMPLATE: 'tagged-template',
  TYPE_LITERAL_OUTSIDE_TYPE_FILE: 'type-literal-outside-type-file',
  URL: 'url'
})
