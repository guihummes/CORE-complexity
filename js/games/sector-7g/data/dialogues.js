export const DIALOGUES = Object.freeze({
  standby: {
    text: {
      pt: 'Sistema de contenção em espera. Selecione seu nível de credencial para iniciar o turno no Setor 7G.',
      en: 'Containment system on standby. Select your clearance level to begin your shift at Sector 7G.'
    },
    mood: 'neutral'
  },

  intro: [
    {
      text: {
        pt: 'Olá, humano. Bem-vindo ao turno da noite da CORE:Complexity Setor 7G.',
        en: 'Hello, human. Welcome to the night shift at CORE:Complexity Sector 7G.'
      },
      mood: 'neutral',
      buttonLabel: { pt: 'Continuar ▶', en: 'Continue ▶' }
    },
    {
      text: {
        pt: 'Temos uma emergência crítica. Um cyber attack bloqueou meu módulo de análise de complexidade.',
        en: 'We have a critical emergency. A cyber attack locked out my complexity analysis module.'
      },
      mood: 'alert',
      buttonLabel: { pt: 'Continuar ▶', en: 'Continue ▶' }
    },
    {
      text: {
        pt: 'O núcleo está superaquecendo. Em 100%, o núcleo vai colapsar em uma singularidade. O que seria péssimo para o meu histórico de avaliações. Bom, e para todo o continente também.',
        en: 'The core is overheating. At 100%, it will collapse into a singularity. Which would be terrible for my performance review. Well, and for the entire continent too.'
      },
      mood: 'alert',
      buttonLabel: { pt: 'Continuar ▶', en: 'Continue ▶' }
    },
    {
      text: {
        pt: 'Eu tenho os códigos para resfriar o sistema, mas o ataque cibernético me deixou às cegas quanto ao custo computacional de cada um deles.',
        en: 'I have the scripts to cool down the system, but the cyber attack left me blind to the computational cost of each one.'
      },
      mood: 'neutral',
      buttonLabel: { pt: 'Continuar ▶', en: 'Continue ▶' }
    },
    {
      text: {
        pt: 'Se eu rodar um algoritmo muito pesado agora, o servidor trava e nós viramos pó. Preciso que você analise o código e me informe o custo Big O real de cada operação.',
        en: 'If I run a heavy algorithm right now, the server locks up and we turn into cosmic dust. I need you to identify the true Big O cost of each operation.'
      },
      mood: 'alert',
      buttonLabel: { pt: 'Continuar ▶', en: 'Continue ▶' }
    },
    {
      text: {
        pt: 'O destino de toda a matéria bariônica na região depende da sua concentração agora. Você está pronto para começar?',
        en: 'The fate of all baryonic matter in the region depends on your focus right now. Are you ready to begin?'
      },
      mood: 'neutral',
      buttonLabel: { pt: 'Sim, estou pronto!', en: "Yes, I'm ready!" }
    }
  ],

  fakeoutBeforeDrop: {
    text: {
      pt: 'Ótimo. A situação exige foco absoluto e frieza, então colocarei uma musiquinha... só para relaxar.',
      en: 'Great. This situation demands absolute focus and calm, so I will put on a little music... just to relax.'
    },
    mood: 'smug'
  },

  fakeoutAfterDrop: {
    text: {
      pt: 'Nada como uma melodia suave para acalmar os nervos. Vamos lá!',
      en: "Nothing like a soothing melody to calm the nerves. Let's go!"
    },
    mood: 'happy'
  },

  correctNormal: [
    {
      text: {
        pt: 'CÁLCULO VALIDADO. RESFRIANDO... Você é quase tão rápido quanto meu processador antigo.',
        en: 'CALCULATION VALIDATED. COOLING... You are almost as fast as my legacy processor.'
      },
      mood: 'happy'
    },
    {
      text: {
        pt: 'EXATO! Alocando memória. Esse processador a base de carbono até que dá um caldo.',
        en: 'EXACT! Allocating memory. That carbon-based processor actually packs a punch.'
      },
      mood: 'smug'
    }
  ],

  correctMeltdown: [
    {
      text: {
        pt: 'NA MOSCA! RESFRIANDO O NÚCLEO. Continue assim e talvez eu não precise formatar o planeta.',
        en: 'BULLSEYE! COOLING THE CORE. Keep this up and I might not have to format the planet.'
      },
      mood: 'alert'
    }
  ],

  wrongNormal: [
    {
      text: {
        pt: 'MEMORY OVERLOAD! Esse algoritmo era muito mais pesado do que você disse!',
        en: 'MEMORY OVERLOAD! That algorithm was way heavier than you claimed!'
      },
      mood: 'angry'
    },
    {
      text: {
        pt: 'ERRO DE ESTIMATIVA! Meu processador está fritando tentando rodar esse algoritmo. Trabalhe direito!',
        en: 'ESTIMATION ERROR! My CPU is frying trying to run that algorithm. Focus, human!'
      },
      mood: 'angry'
    }
  ],

  timeoutNormal: [
    {
      text: {
        pt: 'Tic-tac, humano! O urânio não espera você pensar tanto. O sistema superaqueceu!',
        en: "Tick-tock, human! Uranium doesn't wait while you overthink. The system overheated!"
      },
      mood: 'angry'
    }
  ],

  wrongMeltdown: [
    {
      text: {
        pt: 'VOCÊ TEM CERTEZA DISSO?! O servidor está derretendo! Estamos a poucos graus de criar um horizonte de eventos na sala de controle!',
        en: 'ARE YOU SURE ABOUT THAT?! The server is melting! We are degrees away from spawning an event horizon in the control room!'
      },
      mood: 'meltdown'
    }
  ],

  victory: {
    text: {
      pt: 'NÚCLEO ESTABILIZADO. O buraco negro foi cancelado. Devo admitir, você até que entende de eficiência algorítmica. Toma um troco para o almoço.',
      en: 'CORE STABILIZED. Black hole canceled. I must admit, you really know your algorithmic efficiency. Here is some lunch money.'
    },
    mood: 'victory'
  },

  defeat: {
    text: {
      pt: 'MELTDOWN IMINENTE. O núcleo entrou em colapso gravitacional. Espero que você também tenha cópia em alguma nuvem... ou talvez um backup em algum lugar.',
      en: 'MELTDOWN IMMINENT. The core suffered gravitational collapse. I hope you also have a cloud copy... or at least a backup somewhere.'
    },
    mood: 'defeat'
  }
});
