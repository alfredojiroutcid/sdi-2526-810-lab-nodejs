const {ObjectId} = require("mongodb");
module.exports = function(app,favoriteSongsRepository) {

    app.get("/songs/favorites", function (req, res) {
        favoriteSongsRepository.getFavoritesSongs(req.session.user,{}).then(result => {
            res.status(200).send(result);
        })
    })

    app.post("/songs/favorites/add/:songId", function (req, res) {
        try {
            let song = {
                song_id: new ObjectId(req.params.songId), // Añadido 'new'
                title: req.body.title,
                price: req.body.price, // Asegura que sea número
                date: new Date(),
                user: req.session.user
            };

            favoriteSongsRepository.insertFavoriteSong(song).then(result => {
                res.send("Canción añadida a favoritos correctamente");
            }).catch(error => {
                res.send("Error: " + error.message);
            });
        } catch (e) {
            res.send("Error de formato en ID: " + e.message);
        }
    });
    app.get("/songs/favorites/delete/:songId",function (req, res) {
        let songId = new ObjectId(req.params.songId);
        favoriteSongsRepository.deleteFavoriteSong(songId).then(result => {
            res.send("Canción eliminada de favoritos correctamente");
        }).catch(error => {
            res.send("Se ha producido un error al eliminar la canción de favoritos: " + error.message);
        });
    })
}
