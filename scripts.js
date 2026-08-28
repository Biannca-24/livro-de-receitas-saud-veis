const form = document.querySelector('.search-form')
const recipesList = document.querySelector('.recipe-list')
const recipeDetails = document.querySelector('#recipeDetails')
const modalOverlay = document.querySelector('#modalOverlay')
const tabTodas = document.querySelector('#tabTodas')
const tabFavoritas = document.querySelector('#tabFavoritas')

let todasReceitas = []
let favoritos = JSON.parse(localStorage.getItem('favoritos')) || []
let modoAtual = 'todas' // 'todas' ou 'favoritas'
let termoAtual = ''
let categoriasExpandidas = {} // controla quais categorias já mostram todas as receitas

const LIMITE_INICIAL = 3 // quantas receitas mostrar por categoria antes do "Ver mais"

// Carrega o JSON local assim que a página abre
async function carregarReceitas() {
    const response = await fetch('./recipes.json')
    const data = await response.json()
    todasReceitas = data
    aplicarFiltro()
}

form.addEventListener('submit', function (event) {
    event.preventDefault()
    termoAtual = event.target[0].value
    categoriasExpandidas = {} // nova busca reseta o "Ver mais"
    aplicarFiltro()
})

// Junta busca + modo (todas/favoritas) num único lugar, pra manter tudo consistente
function aplicarFiltro() {
    let resultado = todasReceitas

    const termoBusca = termoAtual.trim().toLowerCase()
    if (termoBusca !== '') {
        resultado = resultado.filter((receita) => {
            const nomeMatch = receita.nome.toLowerCase().includes(termoBusca)
            const categoriaMatch = receita.categoria.toLowerCase().includes(termoBusca)
            const ingredienteMatch = receita.ingredientes.some((ing) =>
                ing.nome.toLowerCase().includes(termoBusca)
            )
            const tagMatch = receita.tags.some((tag) =>
                tag.toLowerCase().includes(termoBusca)
            )
            return nomeMatch || categoriaMatch || ingredienteMatch || tagMatch
        })
    }

    if (modoAtual === 'favoritas') {
        resultado = resultado.filter((receita) => favoritos.includes(receita.id))
    }

    showRecipes(resultado)
}

function mostrarTodas() {
    modoAtual = 'todas'
    categoriasExpandidas = {}
    tabTodas.classList.add('active')
    tabFavoritas.classList.remove('active')
    aplicarFiltro()
}

function mostrarFavoritas() {
    modoAtual = 'favoritas'
    categoriasExpandidas = {}
    tabFavoritas.classList.add('active')
    tabTodas.classList.remove('active')
    aplicarFiltro()
}

function toggleFavorito(event, id) {
    event.stopPropagation() // impede que o clique no coração também abra o modal da receita

    if (favoritos.includes(id)) {
        favoritos = favoritos.filter((favId) => favId !== id)
    } else {
        favoritos.push(id)
    }

    localStorage.setItem('favoritos', JSON.stringify(favoritos))
    aplicarFiltro() // atualiza a tela (importante principalmente na aba Favoritas)
}

function expandirCategoria(categoria) {
    categoriasExpandidas[categoria] = true
    aplicarFiltro()
}

// Ordem fixa em que as categorias aparecem na tela
const ordemCategorias = ["Café da Manhã", "Almoço e Janta", "Sucos e Vitaminas", "Sobremesa"]

function showRecipes(recipes) {
    if (recipes.length === 0) {
        const mensagem = modoAtual === 'favoritas'
            ? 'Você ainda não favoritou nenhuma receita. Clique no ❤️ dos cards para adicionar.'
            : 'Nenhuma receita encontrada. Tente outro termo.'
        recipesList.innerHTML = `<p class="no-results">${mensagem}</p>`
        return
    }

    // Agrupa as receitas por categoria
    const grupos = {}
    recipes.forEach((item) => {
        if (!grupos[item.categoria]) grupos[item.categoria] = []
        grupos[item.categoria].push(item)
    })

    // Monta o HTML seguindo a ordem fixa de categorias (só mostra as que têm receita)
    recipesList.innerHTML = ordemCategorias
        .filter((categoria) => grupos[categoria])
        .map((categoria) => {
            const receitasDaCategoria = grupos[categoria]
            const expandida = categoriasExpandidas[categoria]
            const receitasParaMostrar = expandida
                ? receitasDaCategoria
                : receitasDaCategoria.slice(0, LIMITE_INICIAL)
            const temMais = !expandida && receitasDaCategoria.length > LIMITE_INICIAL

            return `
            <h2 class="category-title">${categoria}</h2>
            <div class="recipe-grid">
                ${receitasParaMostrar.map((item) => {
                    const favoritado = favoritos.includes(item.id)
                    return `
                    <div class="recipe-card" onclick="showRecipeDetails(${item.id})">
                        <div class="card-img-wrap">
                            <img src="${item.imagem}" alt="${item.nome}" loading="lazy">
                            <button class="favorite-btn ${favoritado ? 'active' : ''}" onclick="toggleFavorito(event, ${item.id})" title="Favoritar">
                                ${favoritado ? '♥' : '♡'}
                            </button>
                        </div>
                        <h3>${item.nome}</h3>
                        <div class="tags">${item.tags.join(' · ')}</div>
                    </div>
                    `
                }).join('')}
            </div>
            ${temMais ? `<button class="btn-ver-mais" onclick="expandirCategoria('${categoria}')">Ver mais ${receitasDaCategoria.length - LIMITE_INICIAL} receitas de ${categoria} ↓</button>` : ''}
            `
        }).join('')
}

function showRecipeDetails(id) {
    const recipe = todasReceitas.find((item) => item.id === id)
    if (!recipe) return

    const ingredientesHtml = recipe.ingredientes
        .map((ing) => `<li>${ing.nome} - ${ing.quantidade}</li>`)
        .join('')

    const tagsHtml = recipe.tags
        .map((tag) => `<span>${tag}</span>`)
        .join('')

    recipeDetails.innerHTML = `
        <h2>${recipe.nome}</h2>
        <img src="${recipe.imagem}" alt="${recipe.nome}">
        <div class="recipe-tags">${tagsHtml}</div>
        <div class="recipe-meta">
            <span>⏱️ ${recipe.tempoPreparo}</span>
            <span>🍽️ ${recipe.porcoes} porções</span>
            <span>🔥 ${recipe.calorias}</span>
        </div>
        <h3>Ingredientes</h3>
        <ul>${ingredientesHtml}</ul>
        <h3>Modo de Preparo</h3>
        <p>${recipe.modoPreparo}</p>
    `

    abrirModal()
}

function abrirModal() {
    modalOverlay.classList.add('active')
    document.body.style.overflow = 'hidden' // trava o scroll do fundo enquanto o modal está aberto
}

function fecharModal() {
    modalOverlay.classList.remove('active')
    document.body.style.overflow = '' // libera o scroll do fundo de novo
}

// Fecha o modal se o clique foi no fundo escurecido (fora da caixa de conteúdo)
function fecharModalSeClicouFora(event) {
    if (event.target === modalOverlay) {
        fecharModal()
    }
}

// Fecha o modal também com a tecla Esc
document.addEventListener('keydown', function (event) {
    if (event.key === 'Escape') fecharModal()
})

function voltarInicio() {
    form.reset()               // limpa o campo de busca
    termoAtual = ''
    categoriasExpandidas = {}
    fecharModal()               // fecha o modal, se estiver aberto
    mostrarTodas()               // volta pra aba "Todas" e mostra a lista completa
    window.scrollTo({ top: 0, behavior: 'smooth' }) // rola pro topo da página
}

carregarReceitas()