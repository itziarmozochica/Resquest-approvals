import { ignt } from '../../../plugins/styles/no-unknown-custom-properties.mjs';

/**
 * A rule of its own, not an alias: `plugin` takes the place of `baseRule`. With no reference files every
 * `--ignt-*` read is unknown; a package names its own by setting the rule in its `stylelint.config.mjs`.
 *
 * @type {{ name: string, url: string, plugin: unknown, getDefinition: (severity: 'error' | 'warning') => unknown[] }}
 */
export const rule = {
  name: 'no-unknown-ignt-custom-properties',
  // Lets the aggregator check `name` against this file's own directory.
  url: import.meta.url,
  plugin: ignt.plugin,
  getDefinition: deprecationsSeverity => [true, { severity: deprecationsSeverity, referenceFiles: [] }],
};
