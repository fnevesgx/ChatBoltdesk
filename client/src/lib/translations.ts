import { Language } from '../components/AppSettings';

export type TranslationKey = 
  | 'loading'
  | 'loadingCampaigns'
  | 'loadingCampaignsDescription'
  | 'loadingCampaignsError'
  | 'loadingCampaignsErrorDescription'
  | 'special'
  | 'unassigned'
  | 'starred'
  | 'conversations'
  | 'contacts'
  | 'search'
  | 'ticket'
  | 'newMessage'
  | 'send'
  | 'reply'
  | 'typing'
  | 'online'
  | 'offline'
  | 'apiOffline.title'
  | 'apiOffline.description'
  | 'apiOffline.retry'
  | 'apiOffline.contact'
  | 'lastSeen'
  | 'selectContactTitle'
  | 'selectContactDescription'
  | 'viewContacts'
  | 'available'
  | 'busy'
  | 'away'
  | 'back'
  | 'changePassword'
  | 'transferChat'
  | 'cancel'
  | 'settings'
  | 'logout'
  | 'editProfile'
  | 'special'
  | 'unassigned'
  | 'starred'
  | 'conversations'
  | 'feedback'
  | 'busy'
  | 'youAreOnline'
  | 'youAreBusy'
  | 'statusUpdated'
  | 'statusUpdateError'
  | 'statusUpdateErrorDesc'
  | 'sessionExpired.title'
  | 'sessionExpired.description'
  | 'sessionExpired.securityNote'
  | 'sessionExpired.backToLogin'
  | 'accessDenied.title'
  | 'accessDenied.description'
  | 'accessDenied.rubotApiPermission'
  | 'currentPasswordRequired'
  | 'passwordTooShort'
  | 'passwordNeedsUppercase'
  | 'passwordNeedsLowercase'
  | 'passwordNeedsNumber'
  | 'confirmPasswordRequired'
  | 'passwordsDoNotMatch'
  | 'feedbackSent'
  | 'feedbackSentDesc'
  | 'feedbackError'
  | 'feedbackErrorDesc'
  | 'subjectRequired'
  | 'feedbackMinLength'
  | 'feedbackMaxLength'
  | 'confirm'
  | 'selectAttendant'
  | 'noAttendantsAvailable'
  | 'sharedMedia'
  | 'images'
  | 'files'
  | 'audio'
  | 'noMediaShared'
  | 'contactInfo'
  | 'close'
  | 'addTag'
  | 'selectTag'
  | 'createNewTag'
  | 'tagName'
  | 'tagColor'
  | 'save'
  | 'phoneNumber'
  | 'email'
  | 'attachment'
  | 'emoji'
  | 'recordAudio'
  | 'stopRecording'
  | 'settings'
  | 'settingsDescription'
  | 'general'
  | 'profile'
  | 'notifications'
  | 'sound'
  | 'privacy'
  | 'devices'
  | 'contacts'
  | 'support'
  | 'generalSettings'
  | 'profileSettings'
  | 'notificationSettings'
  | 'soundSettings'
  | 'privacySettings'
  | 'deviceSettings'
  | 'contactSettings'
  | 'supportHelp'
  | 'saveChanges'
  | 'language'
  | 'theme'
  | 'selectLanguage'
  | 'selectTheme'
  | 'lightTheme'
  | 'darkTheme'
  | 'account'
  | 'accountOptions'
  | 'logout'
  | 'logoutConfirmTitle'
  | 'logoutConfirmDescription'
  // Editar perfil e alterar senha
  | 'editProfile'
  | 'editProfileDesc'
  | 'fullName'
  | 'fullNameRequired'
  | 'fullNamePlaceholder'
  | 'nickname'
  | 'invalidEmail'
  | 'emailPlaceholder'
  | 'phonePlaceholder'
  | 'whatsapp'
  | 'countryCode'
  | 'administrator'
  | 'department'
  | 'profileName'
  | 'company'
  | 'companyPlaceholder'
  | 'location'
  | 'locationPlaceholder'
  | 'uploadNewAvatar'
  | 'changeAvatar'
  | 'avatarUploadInfo'
  | 'profileUpdated'
  | 'profileUpdatedDesc'
  | 'profileUpdatedDescription'
  | 'profileUpdateError'
  | 'profileUpdateErrorDesc'
  | 'profileUpdateErrorDescription'
  | 'avatarUpdated'
  | 'avatarUpdatedDesc'
  | 'saveProfile'
  | 'saving'
  | 'fileTooLarge'
  | 'fileTooLargeDescription'
  | 'invalidFileType'
  | 'invalidFileTypeDescription'
  | 'changePasswordDesc'
  | 'currentPassword'
  | 'currentPasswordPlaceholder'
  | 'newPassword'
  | 'newPasswordPlaceholder'
  | 'confirmPassword'
  | 'confirmPasswordPlaceholder'
  | 'passwordRequirements'
  | 'passwordTooShort'
  | 'passwordsDoNotMatch'
  | 'currentPasswordRequired'
  | 'incorrectPassword'
  | 'passwordChanged'
  | 'passwordChangedDesc'
  | 'passwordChangeError'
  | 'passwordChangeErrorDesc'
  | 'savePassword'
  | 'change'
  | 'changing'
  | 'passwordChangedDescription'
  | 'changePasswordDescription'
  | 'confirmPasswordRequired'
  // Feedback dialog
  | 'howToImprove'
  | 'feedbackDescription'
  | 'forSpecificProblems'
  | 'helpCenter'
  | 'orContact'
  | 'support'
  | 'subject'
  | 'selectSubject'
  | 'suggestion'
  | 'bug'
  | 'complaint'
  | 'compliment'
  | 'other'
  | 'feedbackPlaceholder'
  | 'contactPhone'
  | 'contactPhonePlaceholder'
  | 'addMediaFile'
  | 'sendComment'
  // Chaves de transcrição de áudio
  | 'transcribingAudio'
  | 'audioProcessing'
  | 'audioTranscribed'
  | 'transcriptionSuccess'
  | 'transcriptionError'
  | 'transcriptionFailed'
  | 'sendAudioFailed'
  | 'tryAgainLater'
  | 'transcriptionDisabled'
  // Chaves de configuração de transcrição
  | 'enableAudioTranscription'
  | 'audioTranscriptionDescription'
  | 'transcriptionLanguage'
  | 'maxAudioDuration'
  | 'audioLengthRecommendation'
  | 'saveSettings'
  | 'settingsSaved'
  | 'transcriptionSettingsSaved'
  | 'transcriptionSettingsError'
  // Chaves para abas de contatos
  | 'inProgress'
  | 'closed'
  | 'queue'
  | 'allConversations'
  | 'groupConversations'
  | 'recentChats'
  | 'searchContacts'
  // Chaves para o seletor de campanhas
  | 'selectCampaign'
  | 'viewAll'
  | 'campaigns'
  | 'loaded'
  // Chaves para mensagens de erro
  | 'failedToSendMessage'
  | 'errorSendingMessage'
  | 'errorLoadingContacts'
  | 'noContactsInProgress'
  | 'noContactsClosed'
  | 'closedLast90Days'
  | 'noContactsQueue'
  | 'noContactsBot'
  | 'noContactsGroup'
  | 'noContactsAll'
  | 'errorLoadingMessages'
  | 'connectionError'
  | 'reconnecting'
  | 'logoutSuccess'
  | 'logoutSuccessDesc'
  | 'logoutError'
  | 'logoutErrorDesc'
  | 'serverResponseError'
  | 'invalidCredentials'
  | 'authError'
  | 'authErrorDesc'
  | 'tryAgain'
  // Chaves para navegação
  | 'navigation'
  | 'chat'
  | 'departments'
  // Chaves para página de departamentos
  | 'departmentsManagement'
  | 'departmentsDescription'
  | 'searchDepartments'
  | 'newDepartment'
  | 'departmentCode'
  | 'departmentName'
  | 'status'
  | 'active'
  | 'inactive'
  | 'createdAt'
  | 'updatedAt'
  | 'actions'
  | 'edit'
  | 'delete'
  | 'createDepartment'
  | 'editDepartment'
  | 'deleteDepartment'
  | 'createDepartmentDesc'
  | 'editDepartmentDesc'
  | 'deleteDepartmentDesc'
  | 'departmentActive'
  | 'departmentCreated'
  | 'departmentUpdated'
  | 'departmentDeleted'
  | 'errorCreatingDepartment'
  | 'errorUpdatingDepartment'
  | 'errorDeletingDepartment'
  | 'departmentNotFound'
  | 'confirmDeleteDepartment'
  | 'noDepartmentsFound'
  | 'noDepartmentsForSearch'
  | 'searchingFor'
  | 'of'
  | 'selectCountry'
  | 'searchCountryPlaceholder'
  | 'noCountryFound'
  // Chaves para gestão de contatos
  | 'contacts_management'
  | 'contacts_management_description'
  | 'filters'
  | 'contact_number'
  | 'search_by_number'
  | 'contact_name'
  | 'search_by_name'
  | 'origin_service'
  | 'select_service'
  | 'service_number'
  | 'service_number_placeholder'
  | 'attendance'
  | 'last_user'
  | 'last_user_placeholder'
  | 'tag'
  | 'tag_placeholder'
  | 'clear_filters'
  | 'sort_by'
  | 'last_interaction'
  | 'name'
  | 'number'
  | 'service'
  | 'alias'
  | 'origin'
  | 'last_message'
  | 'error_loading_contacts'
  | 'no_contacts_found'
  | 'no_name'
  | 'view'
  | 'showing'
  | 'to'
  | 'previous'
  | 'page'
  | 'next'
  | 'items_per_page'
  | 'click_to_sort'
  | 'ascending'
  | 'descending'
  | 'filtering_by'
  | 'ordering_by'
  | 'expand_filters'
  | 'collapse_filters';

type Translations = {
  [key in Language]: {
    [key in TranslationKey]: string;
  };
};

export const translations: Translations = {
  'pt-BR': {
    // Mensagem de API offline
    'loading': 'Carregando...',
    'loadingCampaigns': 'Carregando campanhas...',
    'loadingCampaignsDescription': 'Carregando campanhas...',
    'loadingCampaignsError': 'Erro ao carregar campanhas',
    'loadingCampaignsErrorDescription': 'Erro ao carregar campanhas',
    'apiOffline.title': 'Serviço Indisponível',
    'apiOffline.description': 'Não foi possível conectar ao serviço BoltDesk. Verifique sua conexão de internet ou tente novamente mais tarde.',
    'apiOffline.retry': 'Tentar Novamente',
    'apiOffline.contact': 'Contatar Suporte',
    
    // Sessão Expirada
    'sessionExpired.title': 'Sessão Expirada',
    'sessionExpired.description': 'Sua sessão no BoltDesk expirou. Por favor, faça login novamente para continuar.',
    'sessionExpired.securityNote': 'Por motivos de segurança, sua sessão foi encerrada após um período de inatividade ou expiração do token de acesso.',
    'sessionExpired.backToLogin': 'Voltar para o Login',
    'accessDenied.title': 'Acesso Negado',
    'accessDenied.description': 'O token de acesso não tem permissão para acessar este recurso da API.',
    'accessDenied.rubotApiPermission': 'Verifique as permissões do token na configuração da API ou faça login novamente.',
    
    // Status do usuário
    available: 'Disponível',
    busy: 'Ocupado',
    away: 'Ausente',
    back: 'Voltar',
    
    // Barra lateral de conversas
    special: 'Especial',
    unassigned: 'Não atribuídos',
    starred: 'Favoritos',
    conversations: 'Conversas',
    
    // Editar perfil e alterar senha
    editProfile: 'Editar Perfil',
    editProfileDesc: 'Atualize suas informações pessoais.',
    fullName: 'Nome completo',
    fullNameRequired: 'O nome completo deve ter pelo menos 3 caracteres',
    fullNamePlaceholder: 'Digite seu nome completo',
    nickname: 'Apelido',
    invalidEmail: 'E-mail inválido',
    emailPlaceholder: 'Digite seu e-mail',
    phonePlaceholder: 'Digite seu telefone',
    whatsapp: 'WhatsApp',
    countryCode: 'País (DDI)',
    administrator: 'Administrador',
    department: 'Departamento',
    profileName: 'Perfil de Acesso',
    selectCountry: 'Selecione o país',
    searchCountryPlaceholder: 'Pesquisar país...',
    noCountryFound: 'Nenhum país encontrado.',
    // Gestão de contatos
    contacts_management: 'Gestão de Contatos',
    contacts_management_description: 'Gerencie e filtre todos os contatos do sistema',
    filters: 'Filtros',
    contact_number: 'Número do Contato',
    search_by_number: 'Buscar por número',
    contact_name: 'Nome do Contato',
    search_by_name: 'Buscar por nome',
    origin_service: 'Origem',
    select_service: 'Selecione o serviço',
    service_number: 'Nro. Atendimento',
    service_number_placeholder: 'Número do serviço',
    attendance: 'Atendimento',
    last_user: 'Último Usuário',
    last_user_placeholder: 'Nome do último usuário',
    tag_placeholder: 'Digite a tag',
    clear_filters: 'Limpar Filtros',
    sort_by: 'Ordenar por',
    last_interaction: 'Última Interação',
    name: 'Nome',
    number: 'Número',
    service: 'Serviço',
    alias: 'Aliás',
    origin: 'Origem',
    last_message: 'Última Mensagem',
    error_loading_contacts: 'Erro ao carregar contatos',
    no_contacts_found: 'Nenhum contato encontrado',
    no_name: 'Sem nome',
    view: 'Visualizar',
    showing: 'Mostrando',
    to: 'até',
    previous: 'Anterior',
    page: 'Página',
    next: 'Próximo',
    items_per_page: 'Itens por página',
    click_to_sort: 'Clique aqui para ordenar',
    ascending: 'Crescente',
    descending: 'Decrescente',
    filtering_by: 'Filtrando por:',
    ordering_by: 'Ordenando por:',
    expand_filters: 'Expandir filtros',
    collapse_filters: 'Ocultar filtros',
    company: 'Empresa',
    companyPlaceholder: 'Digite sua empresa',
    location: 'Localização',
    locationPlaceholder: 'Digite sua localização',
    uploadNewAvatar: 'Clique no ícone para alterar seu avatar',
    changeAvatar: 'Alterar avatar',
    avatarUploadInfo: 'Formatos aceitos: JPEG, PNG, GIF (máx. 5MB)',
    profileUpdated: 'Perfil atualizado',
    profileUpdatedDesc: 'Suas informações foram atualizadas com sucesso',
    profileUpdatedDescription: 'Suas informações de perfil foram atualizadas com sucesso.',
    profileUpdateError: 'Erro ao atualizar perfil',
    profileUpdateErrorDesc: 'Não foi possível salvar as alterações. Tente novamente.',
    profileUpdateErrorDescription: 'Ocorreu um erro ao atualizar seu perfil. Por favor, tente novamente.',
    avatarUpdated: 'Avatar atualizado',
    avatarUpdatedDesc: 'Seu avatar foi atualizado',
    saveProfile: 'Salvar Perfil',
    saving: 'Salvando...',
    fileTooLarge: 'Arquivo muito grande',
    fileTooLargeDescription: 'O tamanho máximo permitido é 5MB.',
    invalidFileType: 'Tipo de arquivo inválido',
    invalidFileTypeDescription: 'Apenas imagens JPEG, PNG e GIF são permitidas.',
    changePasswordDesc: 'Digite sua senha atual e a nova senha.',
    currentPassword: 'Senha atual',
    currentPasswordPlaceholder: 'Digite sua senha atual',
    newPassword: 'Nova senha',
    newPasswordPlaceholder: 'Digite sua nova senha',
    confirmPassword: 'Confirmar senha',
    confirmPasswordPlaceholder: 'Confirme sua nova senha',
    passwordRequirements: 'A senha deve ter pelo menos 8 caracteres',
    passwordTooShort: 'A senha deve ter pelo menos 8 caracteres',
    passwordsDoNotMatch: 'As senhas não coincidem',
    currentPasswordRequired: 'Digite sua senha atual',
    incorrectPassword: 'Senha atual incorreta',
    passwordChanged: 'Senha alterada',
    passwordChangedDesc: 'Sua senha foi alterada com sucesso',
    passwordChangeError: 'Erro ao alterar senha',
    passwordChangeErrorDesc: 'Não foi possível alterar sua senha',
    savePassword: 'Salvar Senha',
    change: 'Alterar',
    changing: 'Alterando...',
    passwordChangedDescription: 'Sua senha foi alterada com sucesso',
    changePasswordDescription: 'Altere sua senha para proteger sua conta',
    confirmPasswordRequired: 'A confirmação de senha é obrigatória',
    passwordNeedsUppercase: 'A senha deve conter pelo menos uma letra maiúscula',
    passwordNeedsLowercase: 'A senha deve conter pelo menos uma letra minúscula',
    passwordNeedsNumber: 'A senha deve conter pelo menos um número',
    youAreOnline: 'Você está Online',
    youAreBusy: 'Você está Ocupado',
    statusUpdated: 'Status atualizado',
    statusUpdateError: 'Erro ao atualizar status',
    statusUpdateErrorDesc: 'Ocorreu um erro ao tentar atualizar seu status',
    feedback: 'Feedback',
    feedbackSent: 'Feedback enviado com sucesso!',
    feedbackSentDesc: 'Obrigado por nos ajudar a melhorar o Boltdesk.',
    feedbackError: 'Erro ao enviar feedback',
    feedbackErrorDesc: 'Ocorreu um erro ao enviar seu feedback. Por favor, tente novamente.',
    subjectRequired: 'Por favor, selecione um assunto.',
    feedbackMinLength: 'A sugestão deve ter pelo menos 10 caracteres.',
    feedbackMaxLength: 'A sugestão não pode exceder 1000 caracteres.',
    
    // Diálogo de feedback
    howToImprove: 'Como podemos melhorar?',
    feedbackDescription: 'Descreva abaixo as suas sugestões de melhoria.',
    forSpecificProblems: 'Se precisar resolver um problema específico, acesse a',
    helpCenter: 'Central de Ajuda',
    orContact: 'ou entre em contato com o nosso',
    support: 'Suporte',
    subject: 'Assunto',
    selectSubject: 'Selecione...',
    suggestion: 'Sugestão de melhoria',
    bug: 'Problema técnico',
    complaint: 'Reclamação',
    compliment: 'Elogio',
    other: 'Outro',
    feedbackPlaceholder: 'Nos dê o seu feedback, por favor.',
    contactPhone: 'Telefone de contato',
    contactPhonePlaceholder: 'Informe o número de telefone',
    addMediaFile: 'Adicione um vídeo ou uma captura de tela',
    sendComment: 'Enviar comentário',
    // Tela de seleção de contato
    selectContactTitle: 'Selecione um contato',
    selectContactDescription: 'Selecione um contato da lista para iniciar uma conversa.',
    viewContacts: 'Ver contatos',
    // Status do usuário
    changePassword: 'Alterar senha',
    // Geral
    contacts: 'Contatos',
    search: 'Pesquisar',
    ticket: 'Atendimento',
    newMessage: 'Nova mensagem',
    send: 'Enviar',
    reply: 'Responder',
    typing: 'digitando...',
    online: 'Online',
    offline: 'Offline',
    lastSeen: 'Visto por último',
    transferChat: 'Transferir Atendimento',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    selectAttendant: 'Selecione o atendente',
    noAttendantsAvailable: 'Nenhum atendente disponível no momento',
    sharedMedia: 'Mídia compartilhada',
    images: 'Imagens',
    files: 'Arquivos',
    audio: 'Áudio',
    noMediaShared: 'Nenhuma mídia compartilhada',
    contactInfo: 'Informações do contato',
    close: 'Fechar',
    addTag: 'Adicionar etiqueta',
    tag: 'Tag',
    selectTag: 'Selecionar etiqueta',
    createNewTag: 'Criar nova etiqueta',
    tagName: 'Nome da etiqueta',
    tagColor: 'Cor da etiqueta',
    save: 'Salvar',
    phoneNumber: 'Número de telefone',
    email: 'E-mail',
    attachment: 'Anexo',
    emoji: 'Emoji',
    recordAudio: 'Gravar áudio',
    stopRecording: 'Parar gravação',
    settings: 'Configurações',
    settingsDescription: 'Configure seu ambiente e personalize suas preferências.',
    general: 'Geral',
    profile: 'Perfil',
    notifications: 'Notificações',
    sound: 'Som',
    privacy: 'Privacidade',
    devices: 'Dispositivos',
    generalSettings: 'Configurações Gerais',
    profileSettings: 'Configurações de Perfil',
    notificationSettings: 'Configurações de Notificações',
    soundSettings: 'Configurações de Som',
    privacySettings: 'Configurações de Privacidade',
    deviceSettings: 'Dispositivos Conectados',
    contactSettings: 'Gerenciamento de Contatos',
    supportHelp: 'Suporte e Ajuda',
    saveChanges: 'Salvar alterações',
    language: 'Idioma',
    theme: 'Tema',
    account: 'Conta',
    accountOptions: 'Opções da Conta',
    logout: 'Sair',
    logoutConfirmTitle: 'Deseja fechar sua sessão?',
    logoutConfirmDescription: 'Antes de fechar sua sessão, verifique se você não possui atendimentos em andamento.',
    selectLanguage: 'Selecione o idioma',
    selectTheme: 'Selecione o tema',
    lightTheme: 'Claro',
    darkTheme: 'Escuro',
    // Transcrição de áudio
    transcribingAudio: 'Transcrevendo áudio',
    audioProcessing: 'A mensagem de áudio está sendo processada',
    audioTranscribed: 'Áudio transcrito',
    transcriptionSuccess: 'A transcrição do áudio foi concluída com sucesso',
    transcriptionError: 'Erro na transcrição',
    transcriptionFailed: 'Não foi possível transcrever o áudio',
    sendAudioFailed: 'Falha ao enviar áudio',
    tryAgainLater: 'Por favor, tente novamente mais tarde',
    transcriptionDisabled: 'Transcrição de áudio não habilitada para este cliente',
    // Configuração de transcrição
    enableAudioTranscription: 'Habilitar Transcrição de Mensagens de Áudio',
    audioTranscriptionDescription: 'Converter automaticamente mensagens de voz em texto usando IA',
    transcriptionLanguage: 'Idioma de Transcrição',
    maxAudioDuration: 'Duração Máxima do Áudio',
    audioLengthRecommendation: 'Arquivos de áudio mais longos podem levar mais tempo para processar. Recomendado: 60s ou menos.',
    saveSettings: 'Salvar Configurações',
    settingsSaved: 'Configurações salvas com sucesso',
    transcriptionSettingsSaved: 'Configurações de transcrição atualizadas com sucesso',
    transcriptionSettingsError: 'Erro ao salvar configurações de transcrição',
    // Abas de contatos
    inProgress: 'Em Atendimento',
    closed: 'Encerrados',
    queue: 'Fila',
    allConversations: 'Todas as Conversas',
    groupConversations: 'Conversas em Grupo',
    recentChats: 'Conversas Recentes',
    searchContacts: 'Pesquisar contatos...',
    // Seletor de campanhas
    selectCampaign: 'Selecione uma Campanha',
    viewAll: 'Visualizar Todos',
    campaigns: 'Campanhas',
    loaded: 'carregado',
    // Mensagens de erro
    failedToSendMessage: 'Falha ao enviar mensagem',
    errorSendingMessage: 'Erro ao enviar mensagem',
    errorLoadingContacts: 'Erro ao carregar contatos',
    noContactsInProgress: 'Nenhum atendimento em andamento',
    noContactsClosed: 'Nenhum atendimento encerrado',
    closedLast90Days: 'Últimos 90 dias',
    noContactsQueue: 'Nenhum atendimento na fila',
    noContactsBot: 'Nenhum atendimento com bot',
    noContactsGroup: 'Nenhuma conversa em grupo',
    noContactsAll: 'Nenhum contato encontrado',
    errorLoadingMessages: 'Erro ao carregar mensagens',
    connectionError: 'Erro de conexão',
    reconnecting: 'Reconectando...',
    logoutSuccess: 'Logout efetuado com sucesso',
    logoutSuccessDesc: 'Você foi desconectado do sistema',
    logoutError: 'Erro ao fazer logout',
    logoutErrorDesc: 'Tente novamente em alguns instantes',
    serverResponseError: 'Erro na resposta do servidor',
    invalidCredentials: 'Credenciais inválidas',
    authError: 'Erro de autenticação',
    authErrorDesc: 'Verifique seus dados e tente novamente',
    tryAgain: 'Tentar novamente',
    // Navegação
    navigation: 'Navegação',
    chat: 'Chat',
    departments: 'Departamentos',
    // Página de departamentos
    departmentsManagement: 'Gerenciamento de Departamentos',
    departmentsDescription: 'Visualize, adicione, edite e exclua departamentos do sistema.',
    searchDepartments: 'Buscar departamentos...',
    newDepartment: 'Novo',
    departmentCode: 'Código',
    departmentName: 'Nome',
    status: 'Status',
    active: 'Ativo',
    inactive: 'Inativo',
    createdAt: 'Data de criação',
    updatedAt: 'Última atualização',
    actions: 'Ações',
    edit: 'Editar',
    delete: 'Excluir',
    createDepartment: 'Criar Departamento',
    editDepartment: 'Editar Departamento',
    deleteDepartment: 'Excluir Departamento',
    createDepartmentDesc: 'Preencha os dados do novo departamento.',
    editDepartmentDesc: 'Edite os dados do departamento.',
    deleteDepartmentDesc: 'Tem certeza que deseja excluir este departamento?',
    departmentActive: 'Departamento ativo',
    departmentCreated: 'Departamento criado com sucesso',
    departmentUpdated: 'Departamento atualizado com sucesso',
    departmentDeleted: 'Departamento excluído com sucesso',
    errorCreatingDepartment: 'Erro ao criar departamento',
    errorUpdatingDepartment: 'Erro ao atualizar departamento',
    errorDeletingDepartment: 'Erro ao excluir departamento',
    departmentNotFound: 'Departamento não encontrado',
    confirmDeleteDepartment: 'Você tem certeza que deseja excluir este departamento?',
    noDepartmentsFound: 'Nenhum departamento cadastrado.',
    noDepartmentsForSearch: 'Nenhum departamento encontrado para a pesquisa realizada.',
    searchingFor: 'Pesquisando por',
    of: 'de'
  },
  'en-US': {
    'loading': 'Loading...',
    'loadingCampaigns': 'Loading campaigns...',
    'loadingCampaignsDescription': 'Loading campaigns...',
    'loadingCampaignsError': 'Error loading campaigns',
    'loadingCampaignsErrorDescription': 'Error loading campaigns',
    // Sidebar categories
    special: 'Special',
    unassigned: 'Unassigned',
    starred: 'Starred',
    conversations: 'Conversations',
    
    // API offline message
    'apiOffline.title': 'Service Unavailable',
    'apiOffline.description': 'Unable to connect to BoltDesk service. Please check your internet connection or try again later.',
    'apiOffline.retry': 'Try Again',
    'apiOffline.contact': 'Contact Support',
    
    // Session Expired
    'sessionExpired.title': 'Session Expired',
    'sessionExpired.description': 'Your BoltDesk session has expired. Please log in again to continue.',
    'sessionExpired.securityNote': 'For security reasons, your session has been terminated after a period of inactivity or token expiration.',
    'sessionExpired.backToLogin': 'Back to Login',
    'accessDenied.title': 'Access Denied',
    'accessDenied.description': 'The access token does not have permission to access this API resource.',
    'accessDenied.rubotApiPermission': 'Check the token permissions in the API configuration or log in again.',
    
    // User status
    available: 'Available',
    busy: 'Busy',
    away: 'Away',
    back: 'Back',
    
    // Edit profile and change password
    editProfile: 'Edit Profile',
    editProfileDesc: 'Update your personal information.',
    fullName: 'Full name',
    fullNameRequired: 'Full name must be at least 3 characters',
    fullNamePlaceholder: 'Enter your full name',
    nickname: 'Nickname',
    invalidEmail: 'Invalid email',
    emailPlaceholder: 'Enter your email',
    phonePlaceholder: 'Enter your phone',
    whatsapp: 'WhatsApp',
    countryCode: 'Country (Code)',
    administrator: 'Administrator',
    department: 'Department',
    profileName: 'Access Profile',
    selectCountry: 'Select country',
    searchCountryPlaceholder: 'Search country...',
    noCountryFound: 'No country found.',
    // Contact Management
    contacts_management: 'Contact Management',
    contacts_management_description: 'Manage and filter all system contacts',
    filters: 'Filters',
    contact_number: 'Contact Number',
    search_by_number: 'Search by number',
    contact_name: 'Contact Name',
    search_by_name: 'Search by name',
    origin_service: 'Origin Service',
    select_service: 'Select service',
    service_number: 'Service Number',
    service_number_placeholder: 'Service number',
    attendance: 'Attendance',
    last_user: 'Last User',
    last_user_placeholder: 'Last user name',
    tag_placeholder: 'Enter tag',
    clear_filters: 'Clear Filters',
    sort_by: 'Sort by',
    last_interaction: 'Last Interaction',
    name: 'Name',
    number: 'Number',
    service: 'Service',
    alias: 'Alias',
    origin: 'Origin',
    last_message: 'Last Message',
    error_loading_contacts: 'Error loading contacts',
    no_contacts_found: 'No contacts found',
    no_name: 'No name',
    view: 'View',
    showing: 'Showing',
    to: 'to',
    previous: 'Previous',
    page: 'Page',
    next: 'Next',
    items_per_page: 'Items per page',
    click_to_sort: 'Click here to sort',
    ascending: 'Ascending',
    descending: 'Descending',
    filtering_by: 'Filtering by:',
    ordering_by: 'Ordering by:',
    expand_filters: 'Expand filters',
    collapse_filters: 'Collapse filters',
    company: 'Company',
    companyPlaceholder: 'Enter your company',
    location: 'Location',
    locationPlaceholder: 'Enter your location',
    uploadNewAvatar: 'Click the icon to change your avatar',
    changeAvatar: 'Change avatar',
    avatarUploadInfo: 'Accepted formats: JPEG, PNG, GIF (max. 5MB)',
    profileUpdated: 'Profile updated',
    profileUpdatedDesc: 'Your information was successfully updated',
    profileUpdatedDescription: 'Your profile information has been successfully updated.',
    profileUpdateError: 'Error updating profile',
    profileUpdateErrorDesc: 'Could not save changes. Please try again.',
    profileUpdateErrorDescription: 'An error occurred while updating your profile. Please try again.',
    avatarUpdated: 'Avatar updated',
    avatarUpdatedDesc: 'Your avatar has been updated',
    saveProfile: 'Save Profile',
    saving: 'Saving...',
    fileTooLarge: 'File too large',
    fileTooLargeDescription: 'The maximum allowed size is 5MB.',
    invalidFileType: 'Invalid file type',
    invalidFileTypeDescription: 'Only JPEG, PNG and GIF images are allowed.',
    changePasswordDesc: 'Enter your current password and the new password.',
    currentPassword: 'Current password',
    currentPasswordPlaceholder: 'Enter your current password',
    newPassword: 'New password',
    newPasswordPlaceholder: 'Enter your new password',
    confirmPassword: 'Confirm password',
    confirmPasswordPlaceholder: 'Confirm your new password',
    passwordRequirements: 'Password must be at least 8 characters long',
    passwordTooShort: 'Password must be at least 8 characters long',
    passwordsDoNotMatch: 'Passwords do not match',
    currentPasswordRequired: 'Enter your current password',
    incorrectPassword: 'Current password is incorrect',
    passwordChanged: 'Password changed',
    passwordChangedDesc: 'Your password has been successfully changed',
    passwordChangeError: 'Error changing password',
    passwordChangeErrorDesc: 'Could not change your password',
    savePassword: 'Save Password',
    change: 'Change',
    changing: 'Changing...',
    passwordChangedDescription: 'Your password has been successfully changed',
    changePasswordDescription: 'Change your password to protect your account',
    confirmPasswordRequired: 'Password confirmation is required',
    passwordNeedsUppercase: 'Password must contain at least one uppercase letter',
    passwordNeedsLowercase: 'Password must contain at least one lowercase letter',
    passwordNeedsNumber: 'Password must contain at least one number',
    youAreOnline: 'You are Online',
    youAreBusy: 'You are Busy',
    statusUpdated: 'Status updated',
    statusUpdateError: 'Status update error',
    statusUpdateErrorDesc: 'An error occurred while updating your status',
    feedback: 'Feedback',
    feedbackSent: 'Feedback sent successfully!',
    feedbackSentDesc: 'Thank you for helping us improve Boltdesk.',
    feedbackError: 'Error sending feedback',
    feedbackErrorDesc: 'An error occurred while sending your feedback. Please try again.',
    subjectRequired: 'Please select a subject.',
    feedbackMinLength: 'Feedback must be at least 10 characters long.',
    feedbackMaxLength: 'Feedback must not exceed 1000 characters.',
    
    // Feedback dialog
    howToImprove: 'How can we improve?',
    feedbackDescription: 'Describe your improvement suggestions below.',
    forSpecificProblems: 'If you need to solve a specific problem, visit our',
    helpCenter: 'Help Center',
    orContact: 'or contact our',
    support: 'Support',
    subject: 'Subject',
    selectSubject: 'Select...',
    suggestion: 'Improvement suggestion',
    bug: 'Technical issue',
    complaint: 'Complaint',
    compliment: 'Compliment',
    other: 'Other',
    feedbackPlaceholder: 'Please give us your feedback.',
    contactPhone: 'Contact phone',
    contactPhonePlaceholder: 'Enter phone number',
    addMediaFile: 'Add a video or a screenshot',
    sendComment: 'Send comment',
    // Contact selection screen
    selectContactTitle: 'Select a contact',
    selectContactDescription: 'Select a contact from the list to start a conversation.',
    viewContacts: 'View contacts',
    // User status
    changePassword: 'Change password',
    // General
    contacts: 'Contacts',
    search: 'Search',
    ticket: 'Ticket',
    newMessage: 'New message',
    send: 'Send',
    reply: 'Reply',
    typing: 'typing...',
    online: 'Online',
    offline: 'Offline',
    lastSeen: 'Last seen',
    transferChat: 'Transfer Chat',
    cancel: 'Cancel',
    confirm: 'Confirm',
    selectAttendant: 'Select attendant',
    noAttendantsAvailable: 'No attendants available at the moment',
    sharedMedia: 'Shared media',
    images: 'Images',
    files: 'Files',
    audio: 'Audio',
    noMediaShared: 'No media shared',
    contactInfo: 'Contact info',
    close: 'Close',
    addTag: 'Add tag',
    tag: 'Tag',
    selectTag: 'Select tag',
    createNewTag: 'Create new tag',
    tagName: 'Tag name',
    tagColor: 'Tag color',
    save: 'Save',
    phoneNumber: 'Phone number',
    email: 'Email',
    attachment: 'Attachment',
    emoji: 'Emoji',
    recordAudio: 'Record audio',
    stopRecording: 'Stop recording',
    settings: 'Settings',
    settingsDescription: 'Configure your environment and personalize your preferences.',
    general: 'General',
    profile: 'Profile',
    notifications: 'Notifications',
    sound: 'Sound',
    privacy: 'Privacy',
    devices: 'Devices',
    generalSettings: 'General Settings',
    profileSettings: 'Profile Settings',
    notificationSettings: 'Notification Settings',
    soundSettings: 'Sound Settings',
    privacySettings: 'Privacy Settings',
    deviceSettings: 'Connected Devices',
    contactSettings: 'Contact Management',
    supportHelp: 'Support and Help',
    saveChanges: 'Save changes',
    language: 'Language',
    theme: 'Theme',
    account: 'Account',
    accountOptions: 'Account Options',
    logout: 'Logout',
    logoutConfirmTitle: 'Do you want to close your session?',
    logoutConfirmDescription: 'Before closing your session, please check if you have any ongoing services.',
    selectLanguage: 'Select language',
    selectTheme: 'Select theme',
    lightTheme: 'Light',
    darkTheme: 'Dark',
    // Audio transcription
    transcribingAudio: 'Transcribing audio',
    audioProcessing: 'The audio message is being processed',
    audioTranscribed: 'Audio transcribed',
    transcriptionSuccess: 'The audio transcription was completed successfully',
    transcriptionError: 'Transcription error',
    transcriptionFailed: 'Could not transcribe the audio',
    sendAudioFailed: 'Failed to send audio',
    tryAgainLater: 'Please try again later',
    transcriptionDisabled: 'Audio transcription not enabled for this client',
    // Transcription settings
    enableAudioTranscription: 'Enable Voice Message Transcription',
    audioTranscriptionDescription: 'Automatically convert voice messages to text using AI',
    transcriptionLanguage: 'Transcription Language',
    maxAudioDuration: 'Maximum Audio Duration',
    audioLengthRecommendation: 'Longer audio files may take more time to process. Recommended: 60s or less.',
    saveSettings: 'Save Settings',
    settingsSaved: 'Settings saved successfully',
    transcriptionSettingsSaved: 'Transcription settings successfully updated',
    transcriptionSettingsError: 'Error saving transcription settings',
    // Contact tabs
    inProgress: 'In Progress',
    closed: 'Closed',
    queue: 'Queue',
    allConversations: 'All Conversations',
    groupConversations: 'Group Conversations',
    recentChats: 'Recent Chats',
    searchContacts: 'Search contacts...',
    // Campaign selector
    selectCampaign: 'Select a Campaign',
    viewAll: 'View All',
    campaigns: 'Campaigns',
    loaded: 'loaded',
    // Error messages
    failedToSendMessage: 'Failed to send message',
    errorSendingMessage: 'Error sending message',
    errorLoadingContacts: 'Error loading contacts',
    noContactsInProgress: 'No conversations in progress',
    noContactsClosed: 'No closed conversations',
    closedLast90Days: 'Last 90 days',
    noContactsQueue: 'No conversations in queue',
    noContactsBot: 'No bot conversations',
    noContactsGroup: 'No group conversations',
    noContactsAll: 'No contacts found',
    errorLoadingMessages: 'Error loading messages',
    connectionError: 'Connection error',
    reconnecting: 'Reconnecting...',
    logoutSuccess: 'Logout successful',
    logoutSuccessDesc: 'You have been disconnected from the system',
    logoutError: 'Logout error',
    logoutErrorDesc: 'Please try again in a few moments',
    serverResponseError: 'Server response error',
    invalidCredentials: 'Invalid credentials',
    authError: 'Authentication Error',
    authErrorDesc: 'Please check your credentials and try again',
    tryAgain: 'Try again',
    // Navigation
    navigation: 'Navigation',
    chat: 'Chat',
    departments: 'Departments',
    // Departments page
    departmentsManagement: 'Departments Management',
    departmentsDescription: 'View, add, edit and delete departments from the system.',
    searchDepartments: 'Search departments...',
    newDepartment: 'New',
    departmentCode: 'Code',
    departmentName: 'Name',
    status: 'Status',
    active: 'Active',
    inactive: 'Inactive',
    createdAt: 'Created at',
    updatedAt: 'Last update',
    actions: 'Actions',
    edit: 'Edit',
    delete: 'Delete',
    createDepartment: 'Create Department',
    editDepartment: 'Edit Department',
    deleteDepartment: 'Delete Department',
    createDepartmentDesc: 'Fill in the details for the new department.',
    editDepartmentDesc: 'Edit the department details.',
    deleteDepartmentDesc: 'Are you sure you want to delete this department?',
    departmentActive: 'Department active',
    departmentCreated: 'Department created successfully',
    departmentUpdated: 'Department updated successfully',
    departmentDeleted: 'Department deleted successfully',
    errorCreatingDepartment: 'Error creating department',
    errorUpdatingDepartment: 'Error updating department',
    errorDeletingDepartment: 'Error deleting department',
    departmentNotFound: 'Department not found',
    confirmDeleteDepartment: 'Are you sure you want to delete this department?',
    noDepartmentsFound: 'No departments found.',
    noDepartmentsForSearch: 'No departments found for your search.',
    searchingFor: 'Searching for',
    of: 'of'
  },
  'es-ES': {
    'loading': 'Cargando...',
    'loadingCampaigns': 'Cargando campanhas...',
    'loadingCampaignsDescription': 'Cargando campanhas...',
    'loadingCampaignsError': 'Error al cargar campanhas',
    'loadingCampaignsErrorDescription': 'Error al cargar campanhas',
    // Sidebar categories
    special: 'Especial',
    unassigned: 'Sin asignar',
    starred: 'Destacado',
    conversations: 'Conversaciones',
    
    // API offline message
    'apiOffline.title': 'Servicio No Disponible',
    'apiOffline.description': 'No se pudo conectar al servicio BoltDesk. Verifique su conexión a Internet o inténtelo más tarde.',
    'apiOffline.retry': 'Intentar de Nuevo',
    'apiOffline.contact': 'Contactar Soporte',
    
    // Sesión expirada
    'sessionExpired.title': 'Sesión Expirada',
    'sessionExpired.description': 'Su sesión en BoltDesk ha expirado. Por favor, inicie sesión nuevamente para continuar.',
    'sessionExpired.securityNote': 'Por razones de seguridad, su sesión se ha cerrado después de un período de inactividad o vencimiento del token de acceso.',
    'sessionExpired.backToLogin': 'Volver al Inicio de Sesión',
    'accessDenied.title': 'Acceso Denegado',
    'accessDenied.description': 'El token de acceso no tiene permiso para acceder a este recurso de la API.',
    'accessDenied.rubotApiPermission': 'Verifique los permisos del token en la configuración de la API o inicie sesión nuevamente.',
    
    // Estado del usuario
    available: 'Disponible',
    busy: 'Ocupado',
    away: 'Ausente',
    back: 'Volver',
    
    // Editar perfil y cambiar contraseña
    editProfile: 'Editar Perfil',
    editProfileDesc: 'Actualice su información personal.',
    fullName: 'Nombre completo',
    fullNameRequired: 'El nombre completo debe tener al menos 3 caracteres',
    fullNamePlaceholder: 'Introduzca su nombre completo',
    nickname: 'Apodo',
    invalidEmail: 'Correo electrónico no válido',
    emailPlaceholder: 'Introduzca su correo electrónico',
    phonePlaceholder: 'Introduzca su teléfono',
    whatsapp: 'WhatsApp',
    countryCode: 'País (Código)',
    administrator: 'Administrador',
    department: 'Departamento',
    profileName: 'Perfil de Acceso',
    selectCountry: 'Seleccionar país',
    searchCountryPlaceholder: 'Buscar país...',
    noCountryFound: 'No se encontró ningún país.',
    // Gestión de contactos
    contacts_management: 'Gestión de Contactos',
    contacts_management_description: 'Gestione y filtre todos los contactos del sistema',
    filters: 'Filtros',
    contact_number: 'Número de Contacto',
    search_by_number: 'Buscar por número',
    contact_name: 'Nombre del Contacto',
    search_by_name: 'Buscar por nombre',
    origin_service: 'Servicio de Origen',
    select_service: 'Seleccionar servicio',
    service_number: 'Número de Servicio',
    service_number_placeholder: 'Número de servicio',
    attendance: 'Atención',
    last_user: 'Último Usuario',
    last_user_placeholder: 'Nombre del último usuario',
    tag_placeholder: 'Introducir etiqueta',
    clear_filters: 'Limpiar Filtros',
    sort_by: 'Ordenar por',
    last_interaction: 'Última Interacción',
    name: 'Nombre',
    number: 'Número',
    service: 'Servicio',
    alias: 'Alias',
    origin: 'Origen',
    last_message: 'Último Mensaje',
    error_loading_contacts: 'Error al cargar contactos',
    no_contacts_found: 'No se encontraron contactos',
    no_name: 'Sin nombre',
    view: 'Ver',
    showing: 'Mostrando',
    to: 'hasta',
    previous: 'Anterior',
    page: 'Página',
    next: 'Siguiente',
    items_per_page: 'Elementos por página',
    click_to_sort: 'Haga clic aquí para ordenar',
    ascending: 'Ascendente',
    descending: 'Descendente',
    filtering_by: 'Filtrando por:',
    ordering_by: 'Ordenando por:',
    expand_filters: 'Expandir filtros',
    collapse_filters: 'Ocultar filtros',
    company: 'Empresa',
    companyPlaceholder: 'Introduzca su empresa',
    location: 'Ubicación',
    locationPlaceholder: 'Introduzca su ubicación',
    uploadNewAvatar: 'Haga clic en el icono para cambiar su avatar',
    changeAvatar: 'Cambiar avatar',
    avatarUploadInfo: 'Formatos aceptados: JPEG, PNG, GIF (máx. 5MB)',
    profileUpdated: 'Perfil actualizado',
    profileUpdatedDesc: 'Su información se ha actualizado con éxito',
    profileUpdatedDescription: 'La información de su perfil se ha actualizado con éxito.',
    profileUpdateError: 'Error al actualizar el perfil',
    profileUpdateErrorDesc: 'No se pudieron guardar los cambios. Inténtelo de nuevo.',
    profileUpdateErrorDescription: 'Ocurrió un error al actualizar su perfil. Por favor, inténtelo de nuevo.',
    avatarUpdated: 'Avatar actualizado',
    avatarUpdatedDesc: 'Su avatar ha sido actualizado',
    saveProfile: 'Guardar Perfil',
    saving: 'Guardando...',
    fileTooLarge: 'Archivo demasiado grande',
    fileTooLargeDescription: 'El tamaño máximo permitido es 5MB.',
    invalidFileType: 'Tipo de archivo no válido',
    invalidFileTypeDescription: 'Solo se permiten imágenes JPEG, PNG y GIF.',
    changePasswordDesc: 'Introduzca su contraseña actual y la nueva contraseña.',
    currentPassword: 'Contraseña actual',
    currentPasswordPlaceholder: 'Introduzca su contraseña actual',
    newPassword: 'Nueva contraseña',
    newPasswordPlaceholder: 'Introduzca su nueva contraseña',
    confirmPassword: 'Confirmar contraseña',
    confirmPasswordPlaceholder: 'Confirme su nueva contraseña',
    passwordRequirements: 'La contraseña debe tener al menos 8 caracteres',
    passwordTooShort: 'La contraseña debe tener al menos 8 caracteres',
    passwordsDoNotMatch: 'Las contraseñas no coinciden',
    currentPasswordRequired: 'Introduzca su contraseña actual',
    incorrectPassword: 'La contraseña actual es incorrecta',
    passwordChanged: 'Contraseña cambiada',
    passwordChangedDesc: 'Su contraseña ha sido cambiada con éxito',
    passwordChangeError: 'Error al cambiar la contraseña',
    passwordChangeErrorDesc: 'No se pudo cambiar su contraseña',
    savePassword: 'Guardar Contraseña',
    change: 'Cambiar',
    changing: 'Cambiando...',
    passwordChangedDescription: 'Su contraseña ha sido cambiada con éxito',
    changePasswordDescription: 'Cambie su contraseña para proteger su cuenta',
    confirmPasswordRequired: 'La confirmación de contraseña es obligatoria',
    passwordNeedsUppercase: 'La contraseña debe contener al menos una letra mayúscula',
    passwordNeedsLowercase: 'La contraseña debe contener al menos una letra minúscula',
    passwordNeedsNumber: 'La contraseña debe contener al menos un número',
    youAreOnline: 'Estás en línea',
    youAreBusy: 'Estás ocupado',
    statusUpdated: 'Estado actualizado',
    statusUpdateError: 'Error al actualizar el estado',
    statusUpdateErrorDesc: 'Se produjo un error al intentar actualizar su estado',
    feedback: 'Comentarios',
    feedbackSent: 'Comentarios enviados con éxito',
    feedbackSentDesc: 'Gracias por ayudarnos a mejorar Boltdesk.',
    feedbackError: 'Error al enviar comentarios',
    feedbackErrorDesc: 'Se produjo un error al enviar sus comentarios. Por favor, inténtelo de nuevo.',
    subjectRequired: 'Por favor, seleccione un asunto.',
    feedbackMinLength: 'Los comentarios deben tener al menos 10 caracteres.',
    feedbackMaxLength: 'Los comentarios no pueden exceder los 1000 caracteres.',
    
    // Diálogo de feedback
    howToImprove: '¿Cómo podemos mejorar?',
    feedbackDescription: 'Describa a continuación sus sugerencias de mejora.',
    forSpecificProblems: 'Si necesita resolver un problema específico, visite nuestro',
    helpCenter: 'Centro de Ayuda',
    orContact: 'o contacte con nuestro',
    support: 'Soporte',
    subject: 'Asunto',
    selectSubject: 'Seleccione...',
    suggestion: 'Sugerencia de mejora',
    bug: 'Problema técnico',
    complaint: 'Reclamación',
    compliment: 'Elogio',
    other: 'Otro',
    feedbackPlaceholder: 'Por favor, dénos su opinión.',
    contactPhone: 'Teléfono de contacto',
    contactPhonePlaceholder: 'Introduzca el número de teléfono',
    addMediaFile: 'Añadir un vídeo o una captura de pantalla',
    sendComment: 'Enviar comentario',
    // Pantalla de selección de contacto
    selectContactTitle: 'Seleccione un contacto',
    selectContactDescription: 'Seleccione un contacto de la lista para iniciar una conversación.',
    viewContacts: 'Ver contactos',
    // Estado del usuario
    changePassword: 'Cambiar contraseña',
    // General
    contacts: 'Contactos',
    search: 'Buscar',
    ticket: 'Ticket',
    newMessage: 'Nuevo mensaje',
    send: 'Enviar',
    reply: 'Responder',
    typing: 'escribiendo...',
    online: 'En línea',
    offline: 'Desconectado',
    lastSeen: 'Última vez',
    transferChat: 'Transferir Chat',
    cancel: 'Cancelar',
    confirm: 'Confirmar',
    selectAttendant: 'Seleccionar asistente',
    noAttendantsAvailable: 'No hay asistentes disponibles en este momento',
    sharedMedia: 'Medios compartidos',
    images: 'Imágenes',
    files: 'Archivos',
    audio: 'Audio',
    noMediaShared: 'No hay medios compartidos',
    contactInfo: 'Información de contacto',
    close: 'Cerrar',
    addTag: 'Añadir etiqueta',
    tag: 'Etiqueta',
    selectTag: 'Seleccionar etiqueta',
    createNewTag: 'Crear nueva etiqueta',
    tagName: 'Nombre de etiqueta',
    tagColor: 'Color de etiqueta',
    save: 'Guardar',
    phoneNumber: 'Número de teléfono',
    email: 'Correo electrónico',
    attachment: 'Adjunto',
    emoji: 'Emoji',
    recordAudio: 'Grabar audio',
    stopRecording: 'Detener grabación',
    settings: 'Configuraciones',
    settingsDescription: 'Configure su entorno y personalice sus preferencias.',
    general: 'General',
    profile: 'Perfil',
    notifications: 'Notificaciones',
    sound: 'Sonido',
    privacy: 'Privacidad',
    devices: 'Dispositivos',
    generalSettings: 'Configuración General',
    profileSettings: 'Configuración de Perfil',
    notificationSettings: 'Configuración de Notificaciones',
    soundSettings: 'Configuración de Sonido',
    privacySettings: 'Configuración de Privacidad',
    deviceSettings: 'Dispositivos Conectados',
    contactSettings: 'Gestión de Contactos',
    supportHelp: 'Soporte y Ayuda',
    saveChanges: 'Guardar cambios',
    language: 'Idioma',
    theme: 'Tema',
    account: 'Cuenta',
    accountOptions: 'Opciones de Cuenta',
    logout: 'Cerrar Sesión',
    logoutConfirmTitle: '¿Desea cerrar su sesión?',
    logoutConfirmDescription: 'Antes de cerrar su sesión, verifique si no tiene atenciones en curso.',
    selectLanguage: 'Seleccionar idioma',
    selectTheme: 'Seleccionar tema',
    lightTheme: 'Claro',
    darkTheme: 'Oscuro',
    // Transcripción de audio
    transcribingAudio: 'Transcribiendo audio',
    audioProcessing: 'El mensaje de audio está siendo procesado',
    audioTranscribed: 'Audio transcrito',
    transcriptionSuccess: 'La transcripción del audio se ha completado con éxito',
    transcriptionError: 'Error en la transcripción',
    transcriptionFailed: 'No se pudo transcribir el audio',
    sendAudioFailed: 'Error al enviar audio',
    tryAgainLater: 'Por favor, inténtelo de nuevo más tarde',
    transcriptionDisabled: 'Transcripción de audio no habilitada para este cliente',
    // Configuración de transcripción
    enableAudioTranscription: 'Habilitar Transcripción de Mensajes de Voz',
    audioTranscriptionDescription: 'Convertir automáticamente mensajes de voz a texto usando IA',
    transcriptionLanguage: 'Idioma de Transcripción',
    maxAudioDuration: 'Duración Máxima del Audio',
    audioLengthRecommendation: 'Los archivos de audio más largos pueden tardar más en procesarse. Recomendado: 60s o menos.',
    saveSettings: 'Guardar Configuración',
    settingsSaved: 'Configuración guardada con éxito',
    transcriptionSettingsSaved: 'Configuración de transcripción actualizada con éxito',
    transcriptionSettingsError: 'Error al guardar la configuración de transcripción',
    // Pestañas de contactos
    inProgress: 'En Progreso',
    closed: 'Cerrados',
    queue: 'En Cola',
    allConversations: 'Todas las Conversaciones',
    groupConversations: 'Conversaciones en Grupo',
    recentChats: 'Chats Recientes',
    searchContacts: 'Buscar contactos...',
    // Selector de campañas
    selectCampaign: 'Seleccionar una Campaña',
    viewAll: 'Ver Todos',
    campaigns: 'Campañas',
    loaded: 'cargado',
    // Mensajes de error
    failedToSendMessage: 'Error al enviar mensaje',
    errorSendingMessage: 'Error al enviar mensaje',
    errorLoadingContacts: 'Error al cargar contactos',
    noContactsInProgress: 'No hay atendimientos en progreso',
    noContactsClosed: 'No hay atendimientos cerrados',
    closedLast90Days: 'Últimos 90 días',
    noContactsQueue: 'No hay atendimientos en cola',
    noContactsBot: 'No hay atendimientos con bot',
    noContactsGroup: 'No hay conversaciones en grupo',
    noContactsAll: 'No se encontraron contactos',
    errorLoadingMessages: 'Error al cargar mensajes',
    connectionError: 'Error de conexión',
    reconnecting: 'Reconectando...',
    logoutSuccess: 'Cierre de sesión exitoso',
    logoutSuccessDesc: 'Has sido desconectado del sistema',
    logoutError: 'Error al cerrar sesión',
    logoutErrorDesc: 'Por favor, inténtelo de nuevo en unos momentos',
    serverResponseError: 'Error en la respuesta del servidor',
    invalidCredentials: 'Credenciales inválidas',
    authError: 'Error de autenticación',
    authErrorDesc: 'Verifique sus credenciales e inténtelo nuevamente',
    tryAgain: 'Intentar de nuevo',
    // Navegación
    navigation: 'Navegación',
    chat: 'Chat',
    departments: 'Departamentos',
    // Página de departamentos
    departmentsManagement: 'Gestión de Departamentos',
    departmentsDescription: 'Ver, añadir, editar y eliminar departamentos del sistema.',
    searchDepartments: 'Buscar departamentos...',
    newDepartment: 'Nuevo',
    departmentCode: 'Código',
    departmentName: 'Nombre',
    status: 'Estado',
    active: 'Activo',
    inactive: 'Inactivo',
    createdAt: 'Fecha de creación',
    updatedAt: 'Última actualización',
    actions: 'Acciones',
    edit: 'Editar',
    delete: 'Eliminar',
    createDepartment: 'Crear Departamento',
    editDepartment: 'Editar Departamento',
    deleteDepartment: 'Eliminar Departamento',
    createDepartmentDesc: 'Complete los datos del nuevo departamento.',
    editDepartmentDesc: 'Edite los datos del departamento.',
    deleteDepartmentDesc: '¿Está seguro de que desea eliminar este departamento?',
    departmentActive: 'Departamento activo',
    departmentCreated: 'Departamento creado con éxito',
    departmentUpdated: 'Departamento actualizado con éxito',
    departmentDeleted: 'Departamento eliminado con éxito',
    errorCreatingDepartment: 'Error al crear departamento',
    errorUpdatingDepartment: 'Error al actualizar departamento',
    errorDeletingDepartment: 'Error al eliminar departamento',
    departmentNotFound: 'Departamento no encontrado',
    confirmDeleteDepartment: '¿Está seguro de que desea eliminar este departamento?',
    noDepartmentsFound: 'No se encontraron departamentos.',
    noDepartmentsForSearch: 'No se encontraron departamentos para su búsqueda.',
    searchingFor: 'Buscando por',
    of: 'de'
  }
};

// Hook para facilitar o uso das traduções
export const useTranslation = (language: Language) => {
  const t = (key: TranslationKey): string => {
    return translations[language][key];
  };
  
  return { t };
};