import { useState } from "react";
import FootballStandings from "./FootballStandings.jsx";
import FootballMatches from "./FootballMatches.jsx";
import FootballFavorites from "./FootballFavorites.jsx";
import "../assets/Football.css";

const TABS = [
    { id: "standings", label: "🏆 Clasificación" },
    { id: "matches", label: "⚽ Partidos" },
    { id: "fav-standings", label: "⭐ Mi Clasificación" },
    { id: "fav-matches", label: "⭐ Mis Partidos" },
    { id: "favorites", label: "🌟 Favoritos" },
];

const FootballPage = () => {
    const [activeTab, setActiveTab] = useState("standings");

    return (
        <div className="football-page">
            <div className="fb-header">
                <h2 className="fb-title">⚽ La Liga</h2>
                <p className="fb-subtitle">Temporada actual · Primera División</p>
            </div>

            <div className="fb-tabs">
                {TABS.map(tab => (
                    <button
                        key={tab.id}
                        className={`fb-tab ${activeTab === tab.id ? "fb-tab-active" : ""}`}
                        onClick={() => setActiveTab(tab.id)}
                    >
                        {tab.label}
                    </button>
                ))}
            </div>

            <div className="fb-content">
                {activeTab === "standings" && <FootballStandings favoritesOnly={false} />}
                {activeTab === "matches" && <FootballMatches favoritesOnly={false} />}
                {activeTab === "fav-standings" && <FootballStandings favoritesOnly={true} />}
                {activeTab === "fav-matches" && <FootballMatches favoritesOnly={true} />}
                {activeTab === "favorites" && <FootballFavorites />}
            </div>
        </div>
    );
};

export default FootballPage;
