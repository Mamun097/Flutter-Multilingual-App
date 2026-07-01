// Converts a camelCase key like "featureDropdown" into "Feature Dropdown"
// for display — no manual key->label map to keep in sync with en.json.
export function humanizeKey(key) {
  return key
    .replace(/([a-z])([A-Z])/g, '$1 $2')   // insert space before capitals
    .replace(/^./, (c) => c.toUpperCase()); // capitalize first letter
}