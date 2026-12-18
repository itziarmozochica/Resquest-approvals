export function buildMatchers(patterns) {
  return patterns.map(pattern => new RegExp(pattern, 'u'));
}

export function matchesAny(value, matchers) {
  return matchers.some(matcher => matcher.test(value));
}

export function getBoundAttributeKey(attribute) {
  return attribute.keySpan?.details ?? attribute.name;
}

export function getStaticAttributeValue(attribute) {
  return typeof attribute.value === 'string' ? attribute.value : '';
}

export function hasAttribute(element, attributeName, expectedValue) {
  const hasStaticAttribute = element.attributes.some(attribute => {
    if (attribute.name !== attributeName) {
      return false;
    }
    return expectedValue === undefined || getStaticAttributeValue(attribute) === expectedValue;
  });

  if (hasStaticAttribute) {
    return true;
  }

  return expectedValue === undefined && element.inputs.some(attribute => getBoundAttributeKey(attribute) === attributeName);
}
