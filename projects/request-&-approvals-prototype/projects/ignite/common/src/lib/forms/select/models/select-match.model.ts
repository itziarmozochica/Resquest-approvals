/**
 * A piece of an option's label, and whether it matches the text the user typed. Internal to `@ignite/common`.
 */
export interface IgntSelectMatchPart {
  isMatch: boolean;
  text: string;
}
