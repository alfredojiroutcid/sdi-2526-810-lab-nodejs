import { useEffect, useState } from "react";
import { apiFetch } from "../services/ApiService.js";
import "../assets/Football.css";

const STATUS_LABELS = {
    SCHEDULED: { label: "Programado", cls: "scheduled" },
    TIMED: { label: "Programado", cls: "scheduled" },
    IN_PLAY: { label: "En juego", cls: "live" },
    PAUSED: { label: "Descanso", cls: "live" },
    FINISHED: { label: "Finalizado", cls: "finished" },
    POSTPONED: { label: "Aplazado", cls: "postponed" },
    CANCELLED: { label: "Cancelado", cls: "postponed" },
};

const formatDate = (dateStr) => {
    const d = new Date(dateStr);
    return d.toLocaleDateString("es-ES", { day: "2-digit", month: "short", year: "numeric", hour: "2-digit", minute: "2-digit" });
};

const FootballMatches = ({ favoritesOnly }) => {
    const [matches, setMatches] = useState([]);
    const [filter, setFilter] = useState("ALL");
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        setLoading(true);
        const url = favoritesOnly
            ? "/api/v1.0/football/favorites/games"
            : "/api/v1.0/football/matches";
        apiFetch(url)
            .then(data => {
                setMatches(data?.matches || []);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, [favoritesOnly]);

    const filtered = filter === "ALL" ? matches : matches.filter(m => m.status === filter);

    if (loading) return <div className="fb-loading">Cargando partidos...</div>;
    if (error) return <div className="fb-error">{error}</div>;

    return (
        <div className="fb-matches">
            <div className="match-filters">
                {["ALL", "SCHEDULED", "IN_PLAY", "FINISHED"].map(f => (
                    <button
                        key={f}
                        className={`filter-btn ${filter === f ? "active" : ""}`}
                        onClick={() => setFilter(f)}
                    >
                        {f === "ALL" ? "Todos" : STATUS_LABELS[f]?.label || f}
                    </button>
                ))}
            </div>

            {filtered.length === 0 ? (
                <div className="fb-empty">No hay partidos{favoritesOnly ? " de tus equipos favoritos" : ""} en esta categoría.</div>
            ) : (
                <div className="matches-list">
                    {filtered.map(match => {
                        const statusInfo = STATUS_LABELS[match.status] || { label: match.status, cls: "" };
                        const isLive = match.status === "IN_PLAY" || match.status === "PAUSED";
                        return (
                            <div key={match.id} className={`match-card ${isLive ? "match-live" : ""}`}>
                                <div className="match-jornada">Jornada {match.matchday}</div>
                                <div className="match-teams">
                                    <div className="match-team">
                                        {match.homeTeam.crest && <img src={match.homeTeam.crest} alt="" className="team-crest-sm" />}
                                        <span>{match.homeTeam.shortName || match.homeTeam.name}</span>
                                    </div>
                                    <div className="match-score">
                                        {match.score?.fullTime?.home !== null && match.score?.fullTime?.home !== undefined
                                            ? `${match.score.fullTime.home} - ${match.score.fullTime.away}`
                                            : "vs"}
                                    </div>
                                    <div className="match-team away">
                                        {match.awayTeam.crest && <img src={match.awayTeam.crest} alt="" className="team-crest-sm" />}
                                        <span>{match.awayTeam.shortName || match.awayTeam.name}</span>
                                    </div>
                                </div>
                                <div className="match-meta">
                                    <span className={`match-status ${statusInfo.cls}`}>{statusInfo.label}</span>
                                    <span className="match-date">{formatDate(match.utcDate)}</span>
                                </div>
                            </div>
                        );
                    })}
                </div>
            )}
        </div>
    );
};

export default FootballMatches;
