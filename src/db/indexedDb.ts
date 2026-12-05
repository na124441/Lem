import { openDB, type DBSchema, type IDBPDatabase } from 'idb';
import type {
  Business,
  Contact,
  Followup,
  Opportunity,
  Problem,
  ProblemFinancial,
  Survey,
  SurveyDraft,
  SyncQueueItem,
} from '@/types/lem';

interface LemDbSchema extends DBSchema {
  businesses: {
    key: string;
    value: Business;
    indexes: { 'by-locality': string; 'by-industry': string };
  };
  contacts: {
    key: string;
    value: Contact;
    indexes: { 'by-business': string };
  };
  surveys: {
    key: string;
    value: Survey;
    indexes: { 'by-business': string; 'by-status': string };
  };
  problems: {
    key: string;
    value: Problem;
    indexes: { 'by-business': string; 'by-survey': string; 'by-priority': string };
  };
  problem_financials: {
    key: string;
    value: ProblemFinancial;
    indexes: { 'by-problem': string };
  };
  opportunities: {
    key: string;
    value: Opportunity;
    indexes: { 'by-problem': string; 'by-domain': string };
  };
  followups: {
    key: string;
    value: Followup;
    indexes: { 'by-business': string; 'by-status': string };
  };
  drafts: {
    key: string;
    value: SurveyDraft;
  };
  sync_queue: {
    key: string;
    value: SyncQueueItem;
  };
  meta: {
    key: string;
    value: { key: string; value: string };
  };
}

const DB_NAME = 'lem-field-db';
const DB_VERSION = 1;

let dbPromise: Promise<IDBPDatabase<LemDbSchema>> | null = null;

export function getDb(): Promise<IDBPDatabase<LemDbSchema>> {
  if (!dbPromise) {
    dbPromise = openDB<LemDbSchema>(DB_NAME, DB_VERSION, {
      upgrade(db) {
        if (!db.objectStoreNames.contains('businesses')) {
          const store = db.createObjectStore('businesses', { keyPath: 'id' });
          store.createIndex('by-locality', 'locality');
          store.createIndex('by-industry', 'industry');
        }
        if (!db.objectStoreNames.contains('contacts')) {
          const store = db.createObjectStore('contacts', { keyPath: 'id' });
          store.createIndex('by-business', 'business_id');
        }
        if (!db.objectStoreNames.contains('surveys')) {
          const store = db.createObjectStore('surveys', { keyPath: 'id' });
          store.createIndex('by-business', 'business_id');
          store.createIndex('by-status', 'status');
        }
        if (!db.objectStoreNames.contains('problems')) {
          const store = db.createObjectStore('problems', { keyPath: 'id' });
          store.createIndex('by-business', 'business_id');
          store.createIndex('by-survey', 'survey_id');
          store.createIndex('by-priority', 'priority');
        }
        if (!db.objectStoreNames.contains('problem_financials')) {
          const store = db.createObjectStore('problem_financials', { keyPath: 'id' });
          store.createIndex('by-problem', 'problem_id');
        }
        if (!db.objectStoreNames.contains('opportunities')) {
          const store = db.createObjectStore('opportunities', { keyPath: 'id' });
          store.createIndex('by-problem', 'problem_id');
          store.createIndex('by-domain', 'technical_domain');
        }
        if (!db.objectStoreNames.contains('followups')) {
          const store = db.createObjectStore('followups', { keyPath: 'id' });
          store.createIndex('by-business', 'business_id');
          store.createIndex('by-status', 'followup_status');
        }
        if (!db.objectStoreNames.contains('drafts')) {
          db.createObjectStore('drafts', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('sync_queue')) {
          db.createObjectStore('sync_queue', { keyPath: 'id' });
        }
        if (!db.objectStoreNames.contains('meta')) {
          db.createObjectStore('meta', { keyPath: 'key' });
        }
      },
    });
  }
  return dbPromise;
}

export async function getMeta(key: string): Promise<string | null> {
  const db = await getDb();
  const row = await db.get('meta', key);
  return row?.value ?? null;
}

export async function setMeta(key: string, value: string): Promise<void> {
  const db = await getDb();
  await db.put('meta', { key, value });
}
