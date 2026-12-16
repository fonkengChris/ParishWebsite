import User from '../models/User.js';
import Parishioner from '../models/Parishioner.js';

/**
 * Brings the account indexes in line with the schemas. Older databases carry indexes that
 * break accounts and records without a username/email/login:
 *   - users.username_1 unique but not sparse → only one email-only account can exist
 *   - parishioners.user_1 unique but not sparse → only one record without an account
 *   - parishioners.email_1 unique (from an old schema) → only one record without an email
 * syncIndexes() drops indexes whose options differ from the schema and recreates them.
 * Idempotent; a no-op on an up-to-date database.
 */
export const syncAccountIndexes = async () => {
  await User.syncIndexes();
  await Parishioner.syncIndexes();
};
