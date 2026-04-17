const {ObjectId} = require("mongodb");
module.exports = function(app,songsRepository) {

    app.get("/songs", function (req, res) {
        let songs = [{
            "title": "Blank space",
            "price": "1.2"
        }, {
            "title": "See you again",
            "price": "1.3"
        }, {
            "title": "Uptown Funk",
            "price": "1.1"
        }];

        let response = {
            seller: 'Tienda de canciones',
            songs: songs
        };

        res.render("shop.twig", response);
    });

    app.get("/singers", function (req, res) {
        console.log("depurar aqui")
        res.send("Lista de cantantes")
    });

    app.get('/add', function(req, res) {
        let response = parseInt(req.query.num1) + parseInt(req.query.num2);
        res.redirect("/publications");
    });

    app.get('/songs/edit/:id', function (req, res) {
        let filter = {_id: new ObjectId(req.params.id)};
        songsRepository.findSong(filter, {}).then(song => {
            res.redirect("/publications");
        }).catch(error => {
            res.status(500).render("error", {
                message: "Se ha producido un error al buscar la cancion",
                error: { status: 500 }
            });
        });
    });
    app.post('/songs/edit/:id', function (req, res) {
        let song = {
            title: req.body.title,
            kind: req.body.kind,
            price: req.body.price,
            author: req.session.user
        }
        let songId = req.params.id;
        let filter = {_id: ObjectId(songId)};
        //que no se cree un documento nuevo, si no existe
        const options = {upsert: false}
        songsRepository.updateSong(song, filter, options).then(result => {
            //res.send("Se ha modificado "+ result.modifiedCount + " registro");
            step1UpdateCover(req.files, songId, function (result) {
                if (result == null) {
                    res.status(401).render("error", {
                        message: "No se ha podido modificar la portada",
                        error: { status: 401 }
                    });
                } else {
                    res.send("Se ha modificado el registro correctamente");
                }
            });
        }).catch(error => {
            res.send("Se ha producido un error al modificar la canción " + error)
        });
    })

    function step1UpdateCover(files, songId, callback) {
        if (files && files.cover != null) {
            let image = files.cover;
            image.mv(app.get("uploadPath") + '/public/covers/' + songId + '.png', function (err) {
                if (err) {
                    callback(null); // ERROR
                } else {
                    step2UpdateAudio(files, songId, callback); // SIGUIENTE
                }
            });
        } else {
            step2UpdateAudio(files, songId, callback); // SIGUIENTE
        }
    };

    function step2UpdateAudio(files, songId, callback) {
        if (files && files.audio != null) {
            let audio = files.audio;
            audio.mv(app.get("uploadPath") + '/public/audios/' + songId + '.mp3', function (err) {
                if (err) {
                    callback(null); // ERROR
                } else {
                    callback(true); // FIN
                }
            });
        } else {
            callback(true); // FIN
        }
    };

    app.get('/songs/add', function (req, res) {
        res.render("songs/add.twig");
    });
    app.post('/songs/add', function (req, res) {

        let song = {
            title: req.body.title,
            kind: req.body.kind,
            price: req.body.price,
            author: req.session.user

        }
        songsRepository.insertSong(song, function (result) {
            if (result.songId !== null && result.songId !== undefined) {
                if (req.files != null) {
                    let image = req.files.cover;
                    image.mv(app.get("uploadPath") + '/public/covers/' + result.songId + '.png')
                        .then(() => {
                            if (req.files.audio != null) {
                                let audio = req.files.audio;
                                audio.mv(app.get("uploadPath") + '/public/audios/' + result.songId + '.mp3')
                                    .then(res.send("Agregada la canción ID:  " + result.songId))
                                    .catch(error =>  res.status(401).render("error", {
                                        message: "No se ha podido subir la canción",
                                        error: { status: 401 }
                                    }));
                            }else {
                                res.send("Agregada la canción ID:  " + result.songId)
                            }
                        })
                        .catch(error =>         res.status(401).render("error", {
                            message: "No se ha podido subir la cancion",
                            error: { status: 401 }
                        }));
                } else {
                    res.send("Agregada la canción ID:  " + result.songId)
                }
            } else {
                res.send("Error al insertar canción " + result.error);
            }
        });

    });

    app.get('/publications', function (req, res) {
        let filter = {author : req.session.user};
        let options = {sort: {title: 1}};
        songsRepository.getSongs(filter, options).then(songs => {
            res.render("publications.twig", {songs: songs});
        }).catch(error => {
            res.status(500).render("error", {
                message: "Se ha producido un error al listar las publicaciones del usuario:",
                error: { status: 500 }
            });
        });
    })
    app.get('/songs/delete/:id', function (req, res) {
        let filter = {_id: new ObjectId(req.params.id)};
        songsRepository.deleteSong(filter, {}).then(result => {
            if (result === null || result.deletedCount === 0) {
                res.send("No se ha podido eliminar el registro");
            } else {
                res.redirect("/publications");
            }
        }).catch(error => {
            res.send("Se ha producido un error al intentar eliminar la canción: " + error)
        });
    })
    app.post('/songs/buy/:id', function (req, res) {
        let songId = new ObjectId(req.params.id);
        let filter = {_id: songId};
        
        songsRepository.findSong(filter, {}).then(song => {
            // Validación 1: Verificar si el usuario es el autor
            if (song.author === req.session.user) {
                res.send("No puedes comprar una canción de la que eres el autor");
            }
            
            // Validación 2: Verificar si el usuario ya compró la canción
            let purchaseFilter = {user: req.session.user, song_id: songId};
            songsRepository.getPurchases(purchaseFilter, {}).then(purchases => {
                if (purchases && purchases.length > 0) {
                    res.send("Ya has comprado esta canción");
                }
                
                //Compra
                let shop = {
                    user: req.session.user,
                    song_id: songId
                }
                songsRepository.buySong(shop).then(result => {
                    if (result.insertedId === null || typeof (result.insertedId) === undefined) {
                        res.send("Se ha producido un error al comprar la canción")
                    } else {
                        res.redirect("/purchases");
                    }
                }).catch(error => {
                    res.send("Se ha producido un error al comprar la canción " + error)
                })
            }).catch(error => {
                res.send("Se ha producido un error al verificar la compra: " + error)
            });
        }).catch(error => {
            res.send("Se ha producido un error al buscar la canción " + error)
        });
    });
    app.get('/purchases', function (req, res) {
        let filter = {user: req.session.user};
        let options = {projection: {_id: 0, song_id: 1}};
        songsRepository.getPurchases(filter, options).then(purchasedIds => {
            const purchasedSongs = purchasedIds.map(song => song.song_id);
            let filter = {"_id": {$in: purchasedSongs}};
            let options = {sort: {title: 1}};
            songsRepository.getSongs(filter, options).then(songs => {
                res.render("purchase.twig", {songs: songs});
            }).catch(error => {
                res.send("Se ha producido un error al listar las publicaciones del usuario: " + error)
            });
        }).catch(error => {
            res.send("Se ha producido un error al listar las canciones del usuario " + error)
        });
    })
    app.get('/songs/:id', function (req, res) {
        let songId = new ObjectId(req.params.id);
        let filter = {_id: songId};
        let options = {};

        songsRepository.findSong(filter, options).then(song => {
            // Función interna para no repetir código de la API de moneda
            function renderWithCurrency(isPurchased) {
                let settings = {
                    url: "https://api.currencyapi.com/v3/latest?apikey=cur_live_gtaAGpnqNiU9g0vbbgBUBwMYuwOcr8tdNhgwfZZg&base_currency=EUR&currencies=USD",
                    method: "get",
                };
                let rest = app.get("rest");

                rest(settings, function (error, response, body) {
                    if (!error && response.statusCode == 200) {
                        let responseObject = JSON.parse(body);
                        let rateUSD = responseObject.data.USD.value;

                        // Cálculo del precio en USD (Precio EUR * Tasa)
                        let songValue = song.price * rateUSD;
                        song.usd = Math.round(songValue * 100) / 100;
                    } else {
                        console.log("Error al consultar la tasa de cambio");
                        song.usd = "No disponible";
                    }

                    res.render("songs/song.twig", {song: song, isPurchased: isPurchased});
                });
            }

            // --- Lógica de autoría y compra ---
            if (song.author === req.session.user) {
                renderWithCurrency(true);
            } else {
                let purchaseFilter = {user: req.session.user, song_id: songId};
                songsRepository.getPurchases(purchaseFilter, {}).then(purchases => {
                    let isPurchased = purchases && purchases.length > 0;
                    renderWithCurrency(isPurchased);
                }).catch(error => {
                    renderWithCurrency(false);
                });
            }

        }).catch(error => {
            res.send("Se ha producido un error al buscar la canción " + error);
        });
    });
    
    app.get('/shop',function (req, res) {
        let filter = {};
        let options = {sort: { title: 1}};
        if(req.query.search != null && typeof(req.query.search) != "undefined" && req.query.search != ""){
            filter = {"title": {$regex: ".*" + req.query.search + ".*"}};
        }

        let page = parseInt(req.query.page); // Es String !!!
        if (typeof req.query.page === "undefined" || req.query.page === null || req.query.page === "0") { //            Puede no venir el param
            page = 1;
        }
        songsRepository.getSongsPg(filter, options, page).then(result => {
            let lastPage = result.total / 4;
            if (result.total % 4 > 0) { // Sobran decimales
                lastPage = lastPage + 1;
            }
            let pages = []; // paginas mostrar
            for (let i = page - 2; i <= page + 2; i++) {
                if (i > 0 && i <= lastPage) {
                    pages.push(i);
                }
            }
            let response = {
                songs: result.songs,
                pages: pages,
                currentPage: page
            }
            res.render("shop.twig", response);
        }).catch(error => {
            res.send("Error al obtener las canciones: " + error.message)
        })
    })
    app.get('/songs/:kind/:id', function(req, res) {
        let response = 'id: ' + req.params.id + '<br>'
            + 'Tipo de música: ' + req.params.kind;
        res.send(response);
    });


    app.get('/promo*', function (req, res) {
        res.send('Respuesta al patrón promo*');
    });
    app.get('/pro*ar', function (req, res) {
        res.send('Respuesta al patrón pro*ar');
    });
};