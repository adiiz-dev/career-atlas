import {sqliteTable,text,primaryKey} from 'drizzle-orm/sqlite-core'

export const records=sqliteTable('records',{
  owner:text('owner').notNull(),key:text('key').notNull(),value:text('value').notNull()
}, t=>[primaryKey({columns:[t.owner,t.key]})])

export const deliveries=sqliteTable('deliveries',{
  owner:text('owner').notNull(),fingerprint:text('fingerprint').notNull(),receipt:text('receipt').notNull()
},t=>[primaryKey({columns:[t.owner,t.fingerprint]})])
