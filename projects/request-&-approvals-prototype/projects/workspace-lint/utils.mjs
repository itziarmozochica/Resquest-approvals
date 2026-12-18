export const isEnforcementEnabled = () => {
  return process.env.WORKSPACE_LINT_ENFORCEMENT_ENABLED !== 'false';
};
