import {sqliteTable,text,integer} from 'drizzle-orm/sqlite-core';
export const staff=sqliteTable('staff',{id:integer('id').primaryKey(),username:text('username').notNull().unique(),password:text('password').notNull(),created:integer('created').notNull()});
export const sessions=sqliteTable('sessions',{token:text('token').primaryKey(),staffId:integer('staff_id').notNull().references(()=>staff.id),expires:integer('expires').notNull()});
export const enquiries=sqliteTable('enquiries',{id:text('id').primaryKey(),name:text('name').notNull(),contact:text('contact').notNull(),location:text('location').notNull(),notes:text('notes').notNull(),selection:text('selection').notNull(),photos:text('photos').notNull(),created:integer('created').notNull(),expires:integer('expires').notNull()});
export const limits=sqliteTable('limits',{key:text('key').primaryKey(),count:integer('count').notNull(),expires:integer('expires').notNull()});
