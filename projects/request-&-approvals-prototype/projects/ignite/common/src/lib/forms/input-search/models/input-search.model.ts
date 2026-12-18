/**
 * Why the list of an Input Search has no suggestions to show, or not all of them yet: they are loading, they could not
 * load, or none matches the text.
 */
export type IgntInputSearchStatus = 'empty' | 'error' | 'loading';
