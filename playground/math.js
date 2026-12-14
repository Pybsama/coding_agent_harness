// A tiny module with a deliberate bug, used to test the agent.
export function add(a, b) {
  // Coerce operands to numbers so this always performs numeric addition.
  return Number(a) + Number(b);
}

export function multiply(a, b) {
  return a * b;
}
