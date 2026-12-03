import axe from 'axe-core';

export interface AccessibilityViolation {
  rule: string;
  elements: string[];
}

export async function accessibilityViolations(
  context: axe.ElementContext,
): Promise<AccessibilityViolation[]> {
  const { violations } = await axe.run(context, {
    runOnly: ['wcag2a', 'wcag2aa', 'wcag21a', 'wcag21aa', 'wcag22aa'],
    resultTypes: ['violations'],
  });
  return violations.map(({ id, nodes }) => ({
    rule: id,
    elements: nodes.map((node) => node.target.flat().join(' ')),
  }));
}
