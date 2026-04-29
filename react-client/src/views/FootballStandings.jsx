import { useEffect, useState } from "react";
import { apiFetch } from "../services/ApiService.js";
import "../assets/Football.css";

const FootballStandings = ({ favoritesOnly }) => {
    const [table, setTable] = useState([]);
    const [loading, setLoading] = useState(true);
    const [error, setError] = useState("");

    useEffect(() => {
        setLoading(true);
        const url = favoritesOnly
            ? "/api/v1.0/football/favorites/standings"
            : "/api/v1.0/football/standings";
        apiFetch(url)
            .then(data => {
                setTable(data?.standings?.[0]?.table || []);
                setLoading(false);
            })
            .catch(err => {
                setError(err.message);
                setLoading(false);
            });
    }, [favoritesOnly]);

    if (loading) return <div className="fb-loading">Cargando clasificación...</div>;
    if (error) return <div className="fb-error">{error}</div>;
    if (table.length === 0) return <div className="fb-empty">No hay datos de clasificación{favoritesOnly ? " (añade equipos favoritos primero)" : ""}.</div>;

    return (
        <div className="fb-standings">
            <table className="standings-table">
                <thead>
                    <tr>
                        <th>#</th>
                        <th>Equipo</th>
                        <th>PJ</th>
                        <th>G</th>
                        <th>E</th>
                        <th>P</th>
                        <th>GF</th>
                        <th>GC</th>
                        <th>DG</th>
                        <th>Pts</th>
                    </tr>
                </thead>
                <tbody>
                    {table.map((entry) => (
                        <tr key={entry.team.id} className={entry.position <= 4 ? "champions" : entry.position <= 6 ? "europa" : entry.position >= 18 ? "relegation" : ""}>
                            <td className="pos">{entry.position}</td>
                            <td className="team-name">
                                {entry.team.crest && <img src={entry.team.crest} alt="" className="team-crest" />}
                                {entry.team.shortName || entry.team.name}
                            </td>
                            <td>{entry.playedGames}</td>
                            <td>{entry.won}</td>
                            <td>{entry.draw}</td>
                            <td>{entry.lost}</td>
                            <td>{entry.goalsFor}</td>
                            <td>{entry.goalsAgainst}</td>
                            <td>{entry.goalDifference > 0 ? `+${entry.goalDifference}` : entry.goalDifference}</td>
                            <td className="pts">{entry.points}</td>
                        </tr>
                    ))}
                </tbody>
            </table>
            <div className="standings-legend">
                <span className="legend-item champions">Champions League</span>
                <span className="legend-item europa">Europa / Conference</span>
                <span className="legend-item relegation">Descenso</span>
            </div>
        </div>
    );
};

export default FootballStandings;
