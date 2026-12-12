
(function(){
  "use strict";

  /* Mobile menu */
  const burger = document.getElementById("burger");
  const navLinks = document.getElementById("navLinks");
  burger.addEventListener("click", function(){
    const open = navLinks.classList.toggle("open");
    burger.setAttribute("aria-expanded", open ? "true" : "false");
    burger.setAttribute("aria-label", open ? "Fechar menu" : "Abrir menu");
  });
  navLinks.addEventListener("click", function(e){
    if (e.target.closest("a")) {
      navLinks.classList.remove("open");
      burger.setAttribute("aria-expanded", "false");
      burger.setAttribute("aria-label", "Abrir menu");
    }
  });

  /* Service tabs */
  const tabs = Array.prototype.slice.call(document.querySelectorAll(".tab"));
  function selectTab(name, focus){
    tabs.forEach(function(t){
      const on = t.getAttribute("data-tab") === name;
      t.setAttribute("aria-selected", on ? "true" : "false");
      t.tabIndex = on ? 0 : -1;
      document.getElementById("panel-" + t.getAttribute("data-tab")).hidden = !on;
      if (on && focus) t.focus();
    });
  }
  tabs.forEach(function(t){
    t.addEventListener("click", function(){ selectTab(t.getAttribute("data-tab"), false); });
  });

  selectTab("barramento", false);
  tabs.forEach(function(tab,index){tab.addEventListener("keydown",function(event){
    const next = event.key === "ArrowRight" ? (index+1)%tabs.length : event.key === "ArrowLeft" ? (index+tabs.length-1)%tabs.length : event.key === "Home" ? 0 : event.key === "End" ? tabs.length-1 : -1;
    if(next>=0){event.preventDefault();selectTab(tabs[next].getAttribute("data-tab"),true);}
  });});
  document.addEventListener("keydown",function(event){if(event.key==="Escape"&&navLinks.classList.contains("open")){navLinks.classList.remove("open");burger.setAttribute("aria-expanded","false");burger.setAttribute("aria-label","Abrir menu");burger.focus();}});
  document.getElementById("pedidoForm").addEventListener("submit",function(event){event.preventDefault();atualizarLinks();waBtn.focus();});
  /* Pedido form */
  const OPCOES = {
    servico: ["Barramento", "Pintura", "Efeitos decorativos", "Barramento + pintura", "Outro serviço"],
    formacao: [
      "Curso online — Geometral School",
      "Imersão na obra — Geometral School",
      "Ainda não sei — quero orientação"
    ]
  };
  let tipo = "servico";
  const segServico = document.getElementById("segServico");
  const segFormacao = document.getElementById("segFormacao");
  const assunto = document.getElementById("assunto");
  const assuntoLabel = document.getElementById("assuntoLabel");
  const waBtn = document.getElementById("waBtn");
  const mailBtn = document.getElementById("mailBtn");

  function preencherAssuntos(selecionado){
    assunto.innerHTML = "";
    OPCOES[tipo].forEach(function(op){
      const o = document.createElement("option");
      o.value = op; o.textContent = op;
      if (op === selecionado) o.selected = true;
      assunto.appendChild(o);
    });
  }
  function setTipo(novo, selecionado){
    tipo = novo;
    segServico.setAttribute("aria-pressed", tipo === "servico" ? "true" : "false");
    segFormacao.setAttribute("aria-pressed", tipo === "formacao" ? "true" : "false");
    assuntoLabel.textContent = tipo === "servico" ? "Serviço pretendido" : "Formato de formação";
    preencherAssuntos(selecionado);
    atualizarLinks();
  }
  segServico.addEventListener("click", function(){ setTipo("servico"); });
  segFormacao.addEventListener("click", function(){ setTipo("formacao"); });
  setTipo("servico");

  /* CTA buttons preselect the form */
  document.querySelectorAll("[data-pedido]").forEach(function(btn){
    btn.addEventListener("click", function(){
      const parts = btn.getAttribute("data-pedido").split(":");
      setTipo(parts[0], parts[1]);
      document.getElementById("contacto").scrollIntoView({behavior:"smooth"});
      setTimeout(function(){ document.getElementById("nome").focus({preventScroll:true}); }, 650);
    });
  });

  /* Build message + keep WhatsApp / e-mail links prefilled */
  function montarMensagem(){
    const nome = document.getElementById("nome").value.trim();
    const local = document.getElementById("localidade").value.trim();
    const detalhes = document.getElementById("mensagem").value.trim();
    const linhas = [];
    linhas.push(tipo === "servico"
      ? "Olá, Geometral! Quero pedir um orçamento."
      : "Olá, Geometral School! Quero informações sobre formação.");
    if (nome) linhas.push("Nome: " + nome);
    linhas.push((tipo === "servico" ? "Serviço: " : "Formação: ") + assunto.value);
    if (local) linhas.push("Localidade: " + local);
    if (detalhes) linhas.push("Detalhes: " + detalhes);
    return linhas.join("\n");
  }
  function atualizarLinks(){
    const texto = montarMensagem();
    waBtn.href = "https://wa.me/351912714277?text=" + encodeURIComponent(texto);
    const titulo = (tipo === "servico" ? "Pedido de orçamento — " : "Informações de formação — ") + assunto.value;
    mailBtn.href = "mailto:geral@geometral.pt?subject=" +
      encodeURIComponent(titulo) + "&body=" + encodeURIComponent(texto);
  }
  document.getElementById("pedidoForm").addEventListener("input", atualizarLinks);
  document.getElementById("pedidoForm").addEventListener("change", atualizarLinks);
  atualizarLinks();
})();
