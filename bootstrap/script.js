
const API_KEY = "55f111804cb47c7e3736090c9be1aeae";
const UNSPLASH_KEY = "hOb88eHCwA67WTHjVA_qe4UJ8VfzFufkDhiEl4ytvcI";


// =================================
// PESQUISAR METEOROLOGIA
// =================================

async function pesquisarTempo() {

    const cidade = document.getElementById("cidade").value.trim();
    const mensagem = document.getElementById("mensagem");

    if (cidade === "") {
        mensagem.textContent = "Escreve o nome de uma cidade!";
        return;
    }

    mensagem.textContent = "A carregar meteorologia...";

    try {

        // OPENWEATHER - TEMPO ATUAL
        const url = `https://api.openweathermap.org/data/2.5/weather?q=${encodeURIComponent(cidade)}&appid=${API_KEY}&units=metric&lang=pt`;

        const resposta = await fetch(url);
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.message || "Erro ao procurar cidade.");
        }

        // OBTER DADOS
        const nomeCidade = dados.name;
        const pais = dados.sys.country;
        const temperatura = Math.round(dados.main.temp);
        const descricao = dados.weather[0].description;
        const codigoIcone = dados.weather[0].icon;

        // MOSTRAR DADOS
        document.getElementById("nomeCidade").textContent =
            nomeCidade + ", " + pais;

        document.getElementById("temperatura").textContent =
            temperatura + " °C";

        document.getElementById("descricao").textContent =
            descricao;

        document.getElementById("iconeTempo").src =
            `https://openweathermap.org/img/wn/${codigoIcone}@4x.png`;

        // PESQUISAR FOTOGRAFIAS
        await pesquisarFotografia(nomeCidade);

        // PESQUISAR PREVISÃO DOS 5 DIAS
        await pesquisarPrevisao(nomeCidade);

        mensagem.textContent = "";

    } catch (erro) {

        console.error(erro);
        mensagem.textContent = "Não foi possível obter a meteorologia.";

    }

}


// =================================
// PESQUISAR 3 FOTOGRAFIAS UNSPLASH
// =================================

async function pesquisarFotografia(cidade) {

    const imagens = document.getElementById("imagensCarrossel");
    const indicadores = document.getElementById("indicadoresCarrossel");

    const elementoCarrossel = document.getElementById("carrosselCidade");

    try {

        const url = `https://api.unsplash.com/search/photos?query=${encodeURIComponent(cidade + " city")}&per_page=3&orientation=landscape&client_id=${UNSPLASH_KEY}`;

        const resposta = await fetch(url);
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error("Erro ao obter fotografias.");
        }

        // DESTRUIR CARROSSEL ANTERIOR
        const carrosselExistente =
            bootstrap.Carousel.getInstance(elementoCarrossel);

        if (carrosselExistente) {
            carrosselExistente.dispose();
        }

        imagens.innerHTML = "";
        indicadores.innerHTML = "";

        if (dados.results.length > 0) {

            dados.results.slice(0, 3).forEach((fotografia, index) => {

                const slide = document.createElement("div");

                slide.className = index === 0
                    ? "carousel-item active"
                    : "carousel-item";

                const img = document.createElement("img");

                img.src = fotografia.urls.regular;
                img.alt = fotografia.alt_description || "Fotografia de " + cidade;
                img.className = "d-block w-100";

                slide.appendChild(img);
                imagens.appendChild(slide);

                // INDICADORES
                const indicador = document.createElement("button");

                indicador.type = "button";
                indicador.setAttribute("data-bs-target", "#carrosselCidade");
                indicador.setAttribute("data-bs-slide-to", index);
                indicador.setAttribute("aria-label", "Fotografia " + (index + 1));

                if (index === 0) {
                    indicador.classList.add("active");
                    indicador.setAttribute("aria-current", "true");
                }

                indicadores.appendChild(indicador);

            });

            // INICIAR CARROSSEL
            new bootstrap.Carousel(elementoCarrossel, {
                interval: 5000,
                ride: "carousel",
                pause: "hover",
                wrap: true
            });

        } else {

            imagens.innerHTML = `
                <div class="carousel-item active">
                    <div class="sem-fotografias">
                        Não foram encontradas fotografias.
                    </div>
                </div>
            `;

        }

    } catch (erro) {

        console.error("Erro Unsplash:", erro);

    }

}


// =================================
// PREVISÃO DOS PRÓXIMOS 5 DIAS
// =================================

async function pesquisarPrevisao(cidade) {

    const previsaoDias = document.getElementById("previsaoDias");

    previsaoDias.innerHTML = "<p>A carregar previsão...</p>";

    try {

        // OPENWEATHER - PREVISÃO 5 DIAS
        const url = `https://api.openweathermap.org/data/2.5/forecast?q=${encodeURIComponent(cidade)}&appid=${API_KEY}&units=metric&lang=pt`;

        const resposta = await fetch(url);
        const dados = await resposta.json();

        if (!resposta.ok) {
            throw new Error(dados.message || "Erro ao obter previsão.");
        }

        const timezone = dados.city.timezone;

        // AGRUPAR POR DIA
        const dias = {};

        dados.list.forEach(item => {

            const dataLocal = new Date(
                (item.dt + timezone) * 1000
            );

            const data = dataLocal.toISOString().split("T")[0];

            if (!dias[data]) {
                dias[data] = [];
            }

            dias[data].push({
                temperatura: item.main.temp,
                icone: item.weather[0].icon,
                hora: dataLocal.getUTCHours()
            });

        });

        // DATA ATUAL DA CIDADE
        const hoje = new Date(Date.now() + timezone * 1000);

        const dataHoje = hoje.toISOString().split("T")[0];

        // SELECIONAR OS 5 DIAS SEGUINTES
        const proximosDias = Object.keys(dias)
            .filter(data => data > dataHoje)
            .sort()
            .slice(0, 5);

        previsaoDias.innerHTML = "";

        // CRIAR OS CARTÕES
        proximosDias.forEach(data => {

            const registos = dias[data];

            // TEMPERATURA MÉDIA
            const soma = registos.reduce(
                (total, item) => total + item.temperatura,
                0
            );

            const temperaturaMedia = Math.round(
                soma / registos.length
            );

            // ÍCONE MAIS PRÓXIMO DO MEIO-DIA
            const previsaoDia = registos.reduce((melhor, atual) => {

                return Math.abs(atual.hora - 12) <
                       Math.abs(melhor.hora - 12)
                    ? atual
                    : melhor;

            });

            // NOME DO DIA
            const dataFormatada = new Date(data + "T12:00:00Z");

            const nomeDia = new Intl.DateTimeFormat("pt-PT", {
                weekday: "short",
                timeZone: "UTC"
            }).format(dataFormatada);

            // ELEMENTO HTML
            const elemento = document.createElement("div");

            elemento.className = "dia-previsao";

            elemento.innerHTML = `
                <span class="nome-dia">${nomeDia}</span>

                <img
                    src="https://openweathermap.org/img/wn/${previsaoDia.icone}.png"
                    alt="Estado do tempo"
                >

                <span class="temperatura-dia">
                    ${temperaturaMedia}°
                </span>
            `;

            previsaoDias.appendChild(elemento);

        });

        if (proximosDias.length === 0) {
            previsaoDias.innerHTML =
                "<p>Não existem previsões disponíveis.</p>";
        }

    } catch (erro) {

        console.error("Erro na previsão:", erro);

        previsaoDias.innerHTML =
            "<p>Não foi possível carregar a previsão.</p>";

    }

}


// =================================
// CARREGAR GUIMARÃES AUTOMATICAMENTE
// =================================

window.addEventListener("DOMContentLoaded", function() {

    document.getElementById("cidade").value = "Guimarães";

    pesquisarTempo();

});


// =================================
// PESQUISAR COM ENTER
// =================================

document.getElementById("cidade").addEventListener("keydown", function(event) {

    if (event.key === "Enter") {
        pesquisarTempo();
    }

});
