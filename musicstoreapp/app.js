var createError = require('http-errors');
var express = require('express');
var path = require('path');
var cookieParser = require('cookie-parser');
var logger = require('morgan');
let  swaggerUi = require('swagger-ui-express');
let  swaggerJsdoc = require('swagger-jsdoc');

let { Song } = require('./schemas/song.schema');
let { SongRequest } = require('./schemas/songRequest.schema');

const swaggerOptions = {
  definition: {
    openapi: '3.0.0',
    info: {
      title: 'API de la tienda de música de SDI',
      version: '1.0.0',
      description: 'Documentación interactiva de la API',
    },
    components: {
      schemas: {
        Song,
        SongRequest

      }
    },
    servers: [
      {
        url: 'http://localhost:8081',
        description: 'Servidor de pruebas de la aplicación',
      },
    ],
  },
  apis: [path.join(__dirname, 'routes/api/songsAPIv1.0.js')],  // ← ruta directa al archivo
};

const swaggerDocs = swaggerJsdoc(swaggerOptions);

var app = express();
let rest = require('request');
app.set('rest', rest);
app.use(function(req, res, next) {
  res.header("Access-Control-Allow-Origin", "*");
  res.header("Access-Control-Allow-Credentials", "true");
  res.header("Access-Control-Allow-Methods", "POST, GET, DELETE, UPDATE, PUT");
  res.header("Access-Control-Allow-Headers", "Origin, X-Requested-With, Content-Type,  Accept, token");
// Debemos especificar todas las headers que se aceptan. Content-Type , token
  next();
});
let jwt = require('jsonwebtoken');
app.set('jwt', jwt);
let expressSession = require('express-session');
app.use(expressSession({
  secret: 'abcdefg',
  resave: true,
  saveUninitialized: true
}));

var indexRouter = require('./routes/index');


//OJO.Solo incluir bodyParser de  tener una versión de express inferior a la 4.16.
let bodyParser = require('body-parser');
app.use(bodyParser.json());
app.use(bodyParser.urlencoded({ extended: true }));

let fileUpload = require('express-fileupload');
app.use(fileUpload({
  limits: { fileSize: 50 * 1024 * 1024 },
  createParentPath: true
}));
let crypto = require('crypto');

app.set('uploadPath', __dirname)
app.set('clave','abcdefg');
app.set('crypto',crypto);



// view engine setup
app.set('views', path.join(__dirname, 'views'));
app.set('view engine', 'twig');

const { MongoClient } = require("mongodb");
const connectionStrings = "mongodb+srv://admin:sdi@musicstoreapp.caekvlx.mongodb.net/?";
const dbClient = new MongoClient(connectionStrings);

const userSessionRouter = require('./routes/userSessionRouter');
const userAudiosRouter = require('./routes/userAudiosRouter');

app.use("/songs/add",userSessionRouter);
app.use("/publications",userSessionRouter);
app.use("/songs/buy",userSessionRouter);
app.use("/purchases",userSessionRouter);
app.use("/audios/",userAudiosRouter);
app.use("/shop/",userSessionRouter);

const userAuthorRouter = require('./routes/userAuthorRouter');
app.use("/songs/edit",userAuthorRouter);
app.use("/songs/delete",userAuthorRouter);

const userTokenRouter = require('./routes/userTokenRoute.js');
app.use("/api/v1.0/songs/", userTokenRouter);
app.use("/api/v1.0/football/", userTokenRouter);

let songsRepository = require("./repositories/songsRepository.js");
songsRepository.init(app, dbClient);

let favoriteTeamsRepository = require("./repositories/favoriteTeamsRepository.js");
favoriteTeamsRepository.init(app, dbClient);

const usersRepository = require("./repositories/usersRepository.js");
usersRepository.init(app, dbClient);
require("./routes/api/songsAPIv1.0.js")(app, songsRepository, usersRepository);
require("./routes/api/footballAPIv1.0.js")(app, favoriteTeamsRepository, usersRepository);
require("./routes/users.js")(app, usersRepository);
require("./routes/favorites")(app, favoriteTeamsRepository);

require("./routes/songs.js")(app, songsRepository);

require("./routes/authors.js")(app);
app.use('/api-docs', swaggerUi.serve, swaggerUi.setup(swaggerDocs));
app.use(logger('dev'));
app.use(express.json());
app.use(express.urlencoded({ extended: false }));
app.use(cookieParser());
app.use(express.static(path.join(__dirname, 'public')));

app.use('/', indexRouter);

// catch 404 and forward to error handler
app.use(function(req, res, next) {
  next(createError(404));
});

// error handler
app.use(function(err, req, res, next) {
  // set locals, only providing error in development
  console.log("Se ha producido un error: "+err)
  res.locals.message = err.message;
  res.locals.error = req.app.get('env') === 'development' ? err : {};

  // render the error page
  res.status(err.status || 500);
  res.render('error');
});

module.exports = app;
