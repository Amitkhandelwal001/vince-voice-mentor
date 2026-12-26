/** Limits shared by the browser and the API routes. */
export const MAX_SAVED_CODE_CHARS = 20_000;
/** About 400 lines. More would make the check slow, costly and less exact. */
export const MAX_REVIEW_CHARS = 12_000;
/** Minutes a new user gets. 1 credit = 1 started minute of voice. */
export const SIGNUP_BONUS = 10;
export const REVIEWS_PER_DAY = 20;
export const CHAT_MESSAGES_PER_DAY = 50;
