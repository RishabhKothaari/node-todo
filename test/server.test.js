const assert = require( 'node:assert/strict' );
const fs = require( 'node:fs' );
const path = require( 'node:path' );
const vm = require( 'node:vm' );
const { createRequire } = require( 'node:module' );
const { test } = require( 'node:test' );
const express = require( 'express' );
const mongoose = require( 'mongoose' );
const Todo = require( '../models/todos' );

test( 'todo routes use promise-based Mongoose queries', async function ( t ) {
	const root = path.join( __dirname, '..' );
	const localRequire = createRequire( path.join( root, 'server.js' ) );
	const records = [];
	let server;
	let readError;
	let writeError;
	let connectionUri;

	t.mock.method( mongoose, 'connect', function ( uri ) {
		connectionUri = uri;
		return Promise.resolve( mongoose );
	} );
	t.mock.method( Todo.collection, 'find', function () {
		return {
			toArray: async function () {
				if ( readError ) {
					throw readError;
				}
				return records.map( record => ( { ...record } ) );
			}
		};
	} );
	t.mock.method( Todo.collection, 'insertOne', async function ( document ) {
		if ( writeError ) {
			throw writeError;
		}
		records.push( { ...document } );
		return { acknowledged: true, insertedId: document._id };
	} );

	const createApp = Object.assign( function () {
		const app = express();
		const listen = app.listen.bind( app );
		app.listen = function ( port, callback ) {
			server = listen( 0, '127.0.0.1', callback );
			return server;
		};
		return app;
	}, express );

	vm.runInNewContext( fs.readFileSync( path.join( root, 'server.js' ), 'utf8' ), {
		require: function ( name ) {
			return name === 'express' ? createApp : localRequire( name );
		},
		__dirname: root,
		process: { env: { MONGODB_URI: 'mongodb://127.0.0.1:27017/todo-test' } },
		console: { log: function () {} }
	}, { filename: 'server.js' } );
	t.after( async function () {
		await new Promise( ( resolve, reject ) => {
			server.close( err => err ? reject( err ) : resolve() );
		} );
	} );
	if ( !server.listening ) {
		await new Promise( resolve => server.once( 'listening', resolve ) );
	}
	assert.equal( connectionUri, 'mongodb://127.0.0.1:27017/todo-test' );
	const url = `http://127.0.0.1:${server.address().port}/api/todos`;
	const post = body => fetch( url, {
		method: 'POST',
		headers: { 'Content-Type': 'application/json' },
		body: JSON.stringify( body )
	} );

	let response = await fetch( url );
	assert.equal( response.status, 200 );
	assert.deepEqual( await response.json(), [] );

	response = await post( { name: 'Updated Mongoose' } );
	assert.equal( response.status, 200 );
	const todos = await response.json();
	assert.equal( todos.length, 1 );
	assert.equal( todos[ 0 ].name, 'Updated Mongoose' );
	assert.equal( todos[ 0 ].done, false );
	assert.deepEqual( todos[ 0 ].subtasks, [] );
	assert.match( todos[ 0 ]._id, /^[a-f0-9]{24}$/ );
	response = await fetch( url );
	assert.deepEqual( await response.json(), todos );

	response = await post( {} );
	assert.equal( response.status, 500 );
	assert.equal( await response.text(), 'Cannot add' );
	assert.equal( records.length, 1 );

	readError = new Error( 'Read failed' );
	response = await fetch( url );
	assert.equal( response.status, 500 );
	await response.text();
	response = await post( { name: 'Saved before read failed' } );
	assert.equal( response.status, 500 );
	await response.text();
	readError = undefined;

	writeError = new Error( 'Write failed' );
	response = await post( { name: 'Not saved' } );
	assert.equal( response.status, 500 );
	await response.text();
	assert.equal( records.length, 2 );
} );
