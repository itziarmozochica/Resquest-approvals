import fs from 'node:fs';
import path from 'node:path';

const projectName = process.env.NG_PROJECT;

/**
 * ESLint formatter
 * @param {LintResult} results
 * @returns
 */
export default function formatter(results) {
  // Initialize built-in rule issues buckets
  const builtInRuleIssues = {
    fatal: {},
    error: {},
    warning: {},
  };

  // Initialize FZ deprecation issues buckets
  const fzDeprecationIssues = {};

  // Process all results
  results.forEach(result => {
    if (!result.messages || result.messages.length === 0) {
      return;
    }

    result.messages.forEach(msg => {
      // Check if this is an FZ deprecation message
      const isFZDeprecation = msg.ruleId?.startsWith('fz/') ?? false;

      if (isFZDeprecation) {
        // This is an FZ deprecation message - add to FZ deprecations issues bucket
        fzDeprecationIssues[msg.ruleId] = (fzDeprecationIssues[msg.ruleId] || 0) + 1;
      } else {
        // This is a built-in rule message - add to built-in rule issues bucket
        const severityName = getRegularSeverityName(msg.severity, msg.fatal);
        const ruleId = msg.ruleId || '(unknown rule)';
        builtInRuleIssues[severityName][ruleId] = (builtInRuleIssues[severityName][ruleId] || 0) + 1;
      }
    });
  });

  // Build output format
  const output = {
    fatal: aggregateRules(builtInRuleIssues.fatal),
    error: aggregateRules(builtInRuleIssues.error),
    warning: aggregateRules(builtInRuleIssues.warning),
    fzDeprecationIssues: aggregateRules(fzDeprecationIssues),
  };

  // Write JSON report
  const reportsDir = process.cwd();
  const jsonOutputPath = path.join(reportsDir, '.reports/lint/eslint-report.json');
  try {
    fs.writeFileSync(jsonOutputPath, JSON.stringify(output, null, 2), 'utf-8');
  } catch (error) {
    console.error(`⚠️ Failed to write JSON: ${error.message}`);
  }

  // Return formatted console output
  const totalIssues = output.fatal.count + output.error.count + output.warning.count;
  const totalFZDeprecations = output.fzDeprecationIssues.count;

  /* prettier-ignore */
  const consoleOutput =
  `
  📊 ESLint Report Summary
    ⚠️  Built-in Issues: ${totalIssues}
    🚨 FZ Deprecation Issues: ${totalFZDeprecations}

  ${jsonOutputPath ? `📄 Detailed report: ${path.relative(process.cwd(), jsonOutputPath)}` : ''}
  `;

  return consoleOutput;
}

/**
 * Converts aggregated rule counts into the output format
 * @param {Object} severityObject - Object with ruleId keys and count values
 * @returns {Object} - Format: { rules: [{ id, count }], count: total }
 */
function aggregateRules(severityObject) {
  return Object.entries(severityObject).reduce(
    (acc, [ruleId, count]) => {
      acc.rules.push({ id: ruleId, count });
      acc.count += count;
      return acc;
    },
    { rules: [], count: 0 },
  );
}

/**
 * Map ESLint severity to severity name
 * 0 = off, 1 = warning, 2 = error
 * @param {number} severity
 * @param {boolean} fatal
 * @returns {string}
 */
function getRegularSeverityName(severity, fatal) {
  if (fatal) {
    return 'fatal';
  }
  if (severity === 2) {
    return 'error';
  }
  if (severity === 1) {
    return 'warning';
  }
  return 'warning'; // Default fallback
}
