//server.js


var express = require( 'express' );

var app = express();

var mongoose = require( 'mongoose' );

//require /config/db
mongoose.connect( process.env.MONGODB_URI || "mongodb://127.0.0.1:27017/material-todo" );

var methodOverride = require( 'method-override' );

var bodyParser = require( 'body-parser' );

bodyParser.urlencoded( {
	'extended': 'true'
} );

app.use( bodyParser.json() );

bodyParser.json( {
	type: 'application/vnd.api+json'
} );

//use static middleware to serve static content.

app.use( express.static( __dirname + '/bower_components' ) );
app.use( express.static( __dirname + '/public' ) );

var Todo = require( './models/todos' );
//require all the routes.

//get
app.get( '/api/todos', async function ( req, res ) {
	try {
		var todos = await Todo.find();
		res.json( todos );
	} catch ( err ) {
		res.status( 500 ).send( err );
	}
} );

//post
app.post( '/api/todos', async function ( req, res ) {
  console.log("server");console.log(req.body);
	if ( req.body.name !== undefined ) {
		try {
			await Todo.create( {
				name: req.body.name,
				done: false,
				subtasks: []
			} );
			var todos = await Todo.find();
			res.json( todos );
		} catch ( err ) {
			res.status( 500 ).send( err );
		}
	} else {
		res.status( 500 )
			.send( "Cannot add" );
	}
} )

app.get( '*', function ( req, res ) {
	// body...
	res.sendFile( '/public/index.html' );
} )
var server = app.listen( 3000, function () {
	var host = server.address()
		.address;
	var port = server.address()
		.port;

	console.log( "I am @:" );
	console.log( host );
	console.log( "on port" );
	console.log( port );
} );
