module.exports = {
    dbClient: null, // Asegúrate de que el nombre coincida con lo que asignas en init
    app: null,
    database: "musicStore",
    collectionName: "favorite_songs",

    init: function (app, dbClient) {
        this.dbClient = dbClient;
        this.app = app;
    },

    getFavoritesSongs: async function (filter, options) {
        try {
            const collection = this.dbClient.db(this.database).collection(this.collectionName);
            const favorites = await collection.find(filter,options).toArray();
            const total = favorites.reduce((sum, song) => sum + Number(song.price), 0);
            return {
                songs: favorites,
                totalPrice: total
            };
        } catch (error) {
            throw new Error("Error al recuperar las canciones favoritas: " + error.message);
        }
    },

    insertFavoriteSong: async function (favoriteSong) {
        try {
            const database = this.dbClient.db(this.database);
            const songsCollection = database.collection(this.collectionName);

            // Verificamos si ya existe
            const existingSong = await songsCollection.findOne({ song_id: favoriteSong.song_id });
            if (existingSong) {
                throw new Error(`La canción ya existe en favoritos.`);
            }

            return await songsCollection.insertOne(favoriteSong);
        } catch (error) {
            console.error("Error en insertFavoriteSong:", error);
            throw (error);
        }
    },

    deleteFavoriteSong: async function (song_id) {
        try {
            const database = this.dbClient.db(this.database);
            const songsCollection = database.collection(this.collectionName);

            const result = await songsCollection.deleteOne({ song_id: song_id });

            if (result.deletedCount === 0) {
                throw new Error(`La canción no existe en favoritos.`);
            }
            return result;
        } catch (error) {
            console.error("Error en deleteFavoriteSong:", error);
            throw (error);
        }
    }
};