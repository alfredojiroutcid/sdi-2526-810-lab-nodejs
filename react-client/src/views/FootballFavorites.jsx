import { useEffect, useState } from "react";
import { apiFetch } from "../services/ApiService.js";
import "../assets/Football.css";

const FootballFavorites = () => {
    const [teams, setTeams] = useState([]);
    const [favorites, setFavorites] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");
    const [msg, setMsg] = useState("");

    const loadData = () => {
        setLoading(true);
        Promise.all([
            apiFetch("/api/v1.0/football/teams"),
            apiFetch("/api/v1.0/football/favorites")
        ])
            .then(([teamsData, favsData]) => {
                setTeams(teamsData?.teams || []);
                setFavorites(favsData?.favorites || []);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    };

    useEffect(() => { loadData(); }, []);

    const isFavorite = (teamId) => favorites.some(f => f.team_id === teamId);

    const toggleFavorite = (team) => {
        if (isFavorite(team.id)) {
            apiFetch(`/api/v1.0/football/favorites/${team.id}`, { method: "DELETE" })
                .then(() => {
                    setFavorites(prev => prev.filter(f => f.team_id !== team.id));
                    showMsg(`${team.name} eliminado de favoritos`);
                })
                .catch(err => setError(err.message));
        } else {
            apiFetch("/api/v1.0/football/favorites", {
                method: "POST",
                body: JSON.stringify({ team_id: team.id, team_name: team.name })
            })
                .then(() => {
                    setFavorites(prev => [...prev, { team_id: team.id, team_name: team.name }]);
                    showMsg(`${team.name} añadido a favoritos`);
                })
                .catch(err => setError(err.message));
        }
    };

    const showMsg = (text) => {
        setMsg(text);
        setTimeout(() => setMsg(""), 2500);
    };

    if (loading) return <div className="fb-loading">Cargando equipos...</div>;
    if (error) return <div className="fb-error">{error}</div>;

    return (
        <div className="fb-favorites">
            <h3 className="section-subtitle">Gestiona tus equipos favoritos</h3>
            {msg && <div className="fb-toast">{msg}</div>}
            <div className="teams-grid">
                {teams.map(team => {
                    const fav = isFavorite(team.id);
                    return (
                        <div key={team.id} className={`team-tile ${fav ? "team-fav" : ""}`} onClick={() => toggleFavorite(team)}>
                            <span className="team-tile-name">{team.name}</span>
                            <span className="team-tile-star">{fav ? "★" : "☆"}</span>
                        </div>
                    );
                })}
            </div>
            {favorites.length > 0 && (
                <div className="fav-summary">
                    <strong>Tus favoritos:</strong> {favorites.map(f => f.team_name || f.team_id).join(", ")}
                </div>
            )}
        </div>
    );
};

export default FootballFavorites;
