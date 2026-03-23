module.exports =function (app){

    const roles = ["cantante", "trompetista", "violinista", "saxofonista", "pianista"];
    app.get("/authors/add", function (req, res) {
        res.render("authors/add.twig", { roles: roles });
    });

    app.post("/authors/add", function (req, res) {
        let response = "Nombre: " + req.body.name +
            " Grupo: " + req.body.group +
            " Rol: " + req.body.rol;
        res.send(response);
    });

    const authors = [
        { name: "Juan", group: "Los Rocks", rol: "cantante" },
        { name: "María", group: "Jazz Band", rol: "pianista" },
        { name: "Carlos", group: "Los Rocks", rol: "trompetista" }
    ];
    app.get("/authors/filter/:rol", function (req, res) {
        let auth = authors.filter(author => author.rol === req.params.rol);
        res.render("authors/authors.twig", { authors: auth });
    });

    app.get("/authors", function (req, res) {
        res.render("authors/authors.twig", { authors: authors });
    });

    app.get("/auth*", function (req, res) {
        res.redirect("/authors")
    })
}