// @ts-check
import { readFileSync } from 'fs';
import { resolve } from 'path';

/** @type {Object|null} */
let cachedAngularJson = null;

/**
 * Reads and parses angular.json from the workspace root.
 * Results are cached for subsequent calls.
 *
 * @returns {Object} Parsed angular.json content
 */
export function getAngularJson() {
  if (cachedAngularJson) {
    return cachedAngularJson;
  }
  const angularJsonPath = resolve(process.cwd(), 'angular.json');
  cachedAngularJson = JSON.parse(readFileSync(angularJsonPath, 'utf-8'));
  return cachedAngularJson;
}

/**
 * Gets a project configuration from angular.json.
 *
 * @param {string | undefined} projectName - The Angular project name
 * @returns {Object} Project configuration
 * @throws {Error} If project is not found
 */
export function getProject(projectName = undefined) {
  const angularJson = getAngularJson();
  const project = projectName ? angularJson.projects[projectName] : angularJson.projects[Object.keys(angularJson.projects)[0]];

  if (!project) {
    throw new Error(`Project "${projectName}" not found in angular.json`);
  }

  return project;
}

/**
 * Gets an architect target configuration from a project.
 *
 * @param {string | undefined} projectName - The Angular project name
 * @param {string} targetName - The target name (e.g., 'lint', 'build', 'serve')
 * @returns {Object} Target configuration
 * @throws {Error} If project or target is not found
 */
export function getArchitectTarget(projectName, targetName) {
  const project = getProject(projectName);
  const target = project.architect?.[targetName];

  if (!target) {
    throw new Error(`Target "${targetName}" not found for project`);
  }

  return target;
}

/**
 * Gets merged options for an architect target, optionally applying a named configuration.
 *
 * @param {string | undefined} projectName - The Angular project name
 * @param {string} targetName - The target name (e.g., 'lint', 'build')
 * @param {string} [configurationName] - Optional configuration name (e.g., 'ci', 'production')
 * @returns {Object} Merged options (base options + configuration overrides)
 */
export function getTargetOptions(projectName, targetName, configurationName) {
  const target = getArchitectTarget(projectName, targetName);

  const baseOptions = target.options || {};

  if (!configurationName) {
    return { ...baseOptions };
  }

  const configOptions = target.configurations?.[configurationName];
  if (!configOptions) {
    console.warn(`Configuration "${configurationName}" not found for ${targetName}, using base options`);
    return { ...baseOptions };
  }

  return { ...baseOptions, ...configOptions };
}
