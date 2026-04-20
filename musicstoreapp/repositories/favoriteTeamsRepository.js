module.exports = {
    dbClient: null,
    app: null,
    database: "musicStore",
    collectionName: "favorite_teams",

    init: function (app, dbClient) {
        this.dbClient = dbClient;
        this.app = app;
    },

    getFavoriteTeams: async function (filter, options) {
        try {
            const collection = this.dbClient.db(this.database).collection(this.collectionName);
            const favorites = await collection.find(filter, options).toArray();
            return favorites;
        } catch (error) {
            throw new Error("Error al recuperar los equipos favoritos: " + error.message);
        }
    },

    insertFavoriteTeam: async function (favoriteTeam) {
        try {
            const database = this.dbClient.db(this.database);
            const teamsCollection = database.collection(this.collectionName);

            // Verificamos si ya existe
            const existingTeam = await teamsCollection.findOne({ team_id: favoriteTeam.team_id, user: favoriteTeam.user });
            if (existingTeam) {
                throw new Error(`El equipo ya existe en favoritos.`);
            }

            return await teamsCollection.insertOne(favoriteTeam);
        } catch (error) {
            console.error("Error en insertFavoriteTeam:", error);
            throw (error);
        }
    },

    deleteFavoriteTeam: async function (team_id, user) {
        try {
            const database = this.dbClient.db(this.database);
            const teamsCollection = database.collection(this.collectionName);

            const result = await teamsCollection.deleteOne({ team_id: team_id, user: user });

            if (result.deletedCount === 0) {
                throw new Error(`El equipo no existe en favoritos.`);
            }
            return result;
        } catch (error) {
            console.error("Error en deleteFavoriteTeam:", error);
            throw (error);
        }
    }
};
