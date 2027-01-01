// Troque aqui as fotos e os áudios padrão.
// Coloque os arquivos nas pastas abaixo, com estes nomes (ou mude os caminhos).
// Se um arquivo não existir, o jogo usa um boneco desenhado ou um som sintetizado.
window.CONFIG_PADRAO = Object.freeze({
  maxFotos: 5,
  fotos: [
    { id: 'criador', nome: 'Criador', src: 'assets/fotos-padrao/criador.png' },
    { id: 'amigo1', nome: 'Amigo 1', src: 'assets/fotos-padrao/amigo1.png' },
    { id: 'amigo2', nome: 'Amigo 2', src: 'assets/fotos-padrao/amigo2.png' }
  ],
  audios: {
    tapa: 'assets/audios-padrao/tapa.mp3',
    buzina: 'assets/audios-padrao/buzina.mp3',
    boing: 'assets/audios-padrao/boing.mp3',
    grito: 'assets/audios-padrao/grito.mp3',
    explosao: 'assets/audios-padrao/explosao.mp3'
  }
});
