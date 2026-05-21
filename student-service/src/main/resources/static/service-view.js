initAdminPage();

const params = new URLSearchParams(window.location.search);
const service = params.get("service") === "library" ? "library" : "finance";
const serviceConfig = {
    finance: {
        path: "/finance/"
    },
    library: {
        path: "/library/"
    }
};

const selected = serviceConfig[service];
const proxyOrigin = window.location.port === "8080" ? window.location.origin : "http://localhost:8080";
const serviceUrl = `${proxyOrigin}${selected.path}`;

document.getElementById("serviceFrame").src = serviceUrl;
