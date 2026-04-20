// Equipos de La Liga (Primera Division) con sus IDs:
// 81: FC Barcelona
// 86: Real Madrid CF
// 94: Villarreal CF
// 78: Club Atlético de Madrid
// 90: Real Betis Balompié
// 558: RC Celta de Vigo
// 92: Real Sociedad de Fútbol
// 82: Getafe CF
// 79: CA Osasuna
// 80: RCD Espanyol de Barcelona
// 298: Girona FC
// 77: Athletic Club
// 87: Rayo Vallecano de Madrid
// 95: Valencia CF
// 89: RCD Mallorca
// 559: Sevilla FC
// 263: Deportivo Alavés
// 285: Elche CF
// 88: Levante UD
// 1048: Real Oviedo

module.exports = function (app, favoriteTeamsRepository, usersRepository) {

    const axios = require('axios');

    const API = axios.create({
        baseURL: 'http://api.football-data.org/v4',
        headers: {
            'X-Auth-Token': '3e14ac7bb0ae4975b9633b7fd55a7004'
        }
    });

    // GET /api/v1.0/football/teams
    // Obtiene la lista de todos los equipos de La Liga con solo ID y nombre
    // https://localhost:4000/api/v1.0/football/teams
    app.get("/api/v1.0/football/teams", async function (req, res) {
        try {
            const response = await API.get('/competitions/PD/standings');
            const standings = response.data.standings[0].table;

            const teams = standings.map(team => ({
                id: team.team.id,
                name: team.team.name
            }));

            res.status(200).json({ teams });
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener equipos",
                details: error.message
            });
        }
    });

    // GET /api/v1.0/football/standings
    // Obtiene la clasificación de La Liga
    // Parámetros de query: favorites (opcional, 'true' para mostrar solo equipos favoritos)
    // Requiere token válido si favorites=true
    // https://localhost:4000/api/v1.0/football/standings?favorites=true
    app.get("/api/v1.0/football/standings", async function (req, res) {
        try {
            const response = await API.get('/competitions/PD/standings');
            let data = response.data;
            if (req.query.favorites === 'true') {
                if (!req.user) {
                    return res.status(401).json({ error: "No autorizado para ver favoritos" });
                }
                const favorites = await favoriteTeamsRepository.getFavoriteTeams({ user: req.user }, {});
                const favoriteTeamIds = favorites.map(fav => fav.team_id);
                data.standings[0].table = data.standings[0].table.filter(team => favoriteTeamIds.includes(team.team.id));
            }
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener clasificación",
                details: error.message
            });
        }
    });

    // GET /api/v1.0/football/matches
    // Obtiene los partidos de La Liga
    // Parámetros de query: favorites (opcional, 'true' para mostrar solo partidos de equipos favoritos)
    // Requiere token válido si favorites=true
    // https://localhost:4000/api/v1.0/football/matches?favorites=true
    app.get("/api/v1.0/football/matches", async function (req, res) {
        try {
            const response = await API.get('/competitions/PD/matches');
            let data = response.data;
            if (req.query.favorites === 'true') {
                if (!req.user) {
                    return res.status(401).json({ error: "No autorizado para ver favoritos" });
                }
                const favorites = await favoriteTeamsRepository.getFavoriteTeams({ user: req.user }, {});
                const favoriteTeamIds = favorites.map(fav => fav.team_id);
                data.matches = data.matches.filter(match => favoriteTeamIds.includes(match.homeTeam.id) || favoriteTeamIds.includes(match.awayTeam.id));
            }
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener partidos",
                details: error.message
            });
        }
    });

    // GET /api/v1.0/football/favorites
    // Obtiene la lista de equipos favoritos del usuario
    // Requiere token válido
    app.get("/api/v1.0/football/favorites", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }
            const favorites = await favoriteTeamsRepository.getFavoriteTeams({ user: req.user }, {});
            res.status(200).json({ favorites });
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener favoritos",
                details: error.message
            });
        }
    });

    // POST /api/v1.0/football/favorites
    // Añade un equipo a favoritos
    // Body: { team_id: number, team_name: string (opcional) }
    // Si no se proporciona team_name, se obtiene automáticamente de la API
    // Requiere token válido
        app.post("/api/v1.0/football/favorites", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }

            let teamName = req.body.team_name;

            // Si no se proporciona el nombre, obtenerlo automáticamente de la API
            if (!teamName) {
                try {
                    const response = await API.get('/competitions/PD/standings');
                    const standings = response.data.standings[0].table;
                    const team = standings.find(t => t.team.id === req.body.team_id);

                    if (team) {
                        teamName = team.team.name;
                    }
                } catch (apiError) {
                    console.error("Error al obtener nombre del equipo de la API:", apiError.message);
                }
            }

            const favoriteTeam = {
                team_id: req.body.team_id,
                team_name: teamName || null,
                user: req.user,
                date: new Date()
            };

            await favoriteTeamsRepository.insertFavoriteTeam(favoriteTeam);
            res.status(201).json({ message: "Equipo añadido a favoritos" });
        } catch (error) {
            res.status(500).json({
                error: "Error al añadir favorito",
                details: error.message
            });
        }
    });

    // DELETE /api/v1.0/football/favorites/:teamId
    // Elimina un equipo de favoritos
    // Parámetros de URL: teamId (ID del equipo)
    // Requiere token válido
    app.delete("/api/v1.0/football/favorites/:teamId", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }
            const teamId = parseInt(req.params.teamId);
            await favoriteTeamsRepository.deleteFavoriteTeam(teamId, req.user);
            res.status(200).json({ message: "Equipo eliminado de favoritos" });
        } catch (error) {
            res.status(500).json({
                error: "Error al eliminar favorito",
                details: error.message
            });
        }
    });

    // GET /api/v1.0/football/favorites/standings
    // Obtiene la clasificación de La Liga filtrada por equipos favoritos del usuario
    // Requiere token válido
    // https://localhost:4000/api/v1.0/football/favorites/standings
    app.get("/api/v1.0/football/favorites/standings", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }
            const response = await API.get('/competitions/PD/standings');
            let data = response.data;
            const favorites = await favoriteTeamsRepository.getFavoriteTeams({ user: req.user }, {});
            const favoriteTeamIds = favorites.map(fav => fav.team_id);
            data.standings[0].table = data.standings[0].table.filter(team => favoriteTeamIds.includes(team.team.id));
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener clasificación de favoritos",
                details: error.message
            });
        }
    });

    // GET /api/v1.0/football/favorites/games
    // Obtiene los partidos de La Liga filtrados por equipos favoritos del usuario
    // Requiere token válido
    // https://localhost:4000/api/v1.0/football/favorites/games
    app.get("/api/v1.0/football/favorites/games", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }
            const response = await API.get('/competitions/PD/matches');
            let data = response.data;
            const favorites = await favoriteTeamsRepository.getFavoriteTeams({ user: req.user }, {});
            const favoriteTeamIds = favorites.map(fav => fav.team_id);
            data.matches = data.matches.filter(match => favoriteTeamIds.includes(match.homeTeam.id) || favoriteTeamIds.includes(match.awayTeam.id));
            res.status(200).json(data);
        } catch (error) {
            res.status(500).json({
                error: "Error al obtener partidos de favoritos",
                details: error.message
            });
        }
    });

    // PUT /api/v1.0/football/favorites/:teamId
    // Actualiza información de un equipo favorito
    // Parámetros de URL: teamId (ID del equipo)
    // Body: { team_name: string (opcional), notes: string (opcional) }
    // Requiere token válido
    // https://localhost:4000/api/v1.0/football/favorites/86
    app.put("/api/v1.0/football/favorites/:teamId", async function (req, res) {
        try {
            if (!req.user) {
                return res.status(401).json({ error: "No autorizado" });
            }
            const teamId = parseInt(req.params.teamId);
            const updateData = {};

            if (req.body.team_name !== undefined && req.body.team_name !== null) {
                updateData.team_name = req.body.team_name;
            }
            if (req.body.notes !== undefined && req.body.notes !== null) {
                updateData.notes = req.body.notes;
            }

            if (Object.keys(updateData).length === 0) {
                return res.status(400).json({ error: "No hay campos para actualizar. Proporciona team_name o notes" });
            }

            const database = favoriteTeamsRepository.dbClient.db(favoriteTeamsRepository.database);
            const collection = database.collection(favoriteTeamsRepository.collectionName);

            const result = await collection.updateOne(
                { team_id: teamId, user: req.user },
                { $set: updateData }
            );

            if (result.matchedCount === 0) {
                return res.status(404).json({ error: "El equipo no existe en favoritos" });
            }

            if (result.modifiedCount === 0) {
                return res.status(400).json({ error: "No se realizó ninguna modificación" });
            }

            res.status(200).json({ message: "Equipo actualizado correctamente" });
        } catch (error) {
            res.status(500).json({
                error: "Error al actualizar favorito",
                details: error.message
            });
        }
    });

};

