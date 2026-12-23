import type { Locale } from './store/useSiteStore'

export type WaitlistCopy = {
  button: string
  adding: string
  successTitle: string
  successMessage: string
  errorTitle: string
  errorMessage: string
  close: string
  confirm: string
}

export const waitlistCopy: Record<Locale, WaitlistCopy> = {
  en: {
    button: 'Join the waitlist',
    adding: 'Joining...',
    successTitle: "You're on the waitlist",
    successMessage:
      "We've added {email} to our waitlist. We'll notify you when we open so you can come enjoy our services.",
    errorTitle: "Couldn't join the waitlist",
    errorMessage:
      'Something went wrong while adding your email. Please try again.',
    close: 'Close',
    confirm: 'Got it',
  },
  zh: {
    button: '加入候补名单',
    adding: '正在加入...',
    successTitle: '已加入候补名单',
    successMessage:
      '我们已将 {email} 加入候补名单。开业后我们会通知您来享受服务。',
    errorTitle: '暂时无法加入候补名单',
    errorMessage: '添加邮箱时出现问题，请稍后重试。',
    close: '关闭',
    confirm: '好的',
  },
  'zh-TW': {
    button: '加入候補名單',
    adding: '正在加入...',
    successTitle: '已加入候補名單',
    successMessage:
      '我們已將 {email} 加入候補名單。開幕後我們會通知您來享受服務。',
    errorTitle: '暫時無法加入候補名單',
    errorMessage: '新增信箱時發生問題，請稍後重試。',
    close: '關閉',
    confirm: '好的',
  },
  es: {
    button: 'Unirse a la lista de espera',
    adding: 'Añadiendo...',
    successTitle: 'Ya estás en la lista de espera',
    successMessage:
      'Hemos añadido {email} a nuestra lista de espera. Te avisaremos cuando abramos para que puedas venir a disfrutar de nuestros servicios.',
    errorTitle: 'No se pudo entrar en la lista de espera',
    errorMessage:
      'Ha ocurrido un problema al añadir tu correo. Inténtalo de nuevo en unos momentos.',
    close: 'Cerrar',
    confirm: 'Entendido',
  },
  fr: {
    button: 'Rejoindre la liste d’attente',
    adding: 'Ajout...',
    successTitle: 'Vous êtes sur la liste d’attente',
    successMessage:
      'Nous avons ajouté {email} à notre liste d’attente. Nous vous préviendrons à l’ouverture pour que vous puissiez venir profiter de nos services.',
    errorTitle: 'Impossible de rejoindre la liste d’attente',
    errorMessage:
      'Un problème est survenu lors de l’ajout de votre e-mail. Veuillez réessayer dans un instant.',
    close: 'Fermer',
    confirm: 'J’ai compris',
  },
  ja: {
    button: 'ウェイティングリストに追加',
    adding: '追加中...',
    successTitle: 'ウェイティングリストに追加しました',
    successMessage:
      '{email} をウェイティングリストに追加しました。オープン時に、サービスをお楽しみいただけるようご連絡いたします。',
    errorTitle: 'ウェイティングリストに追加できませんでした',
    errorMessage:
      'メールアドレスの追加中に問題が発生しました。しばらくしてからもう一度お試しください。',
    close: '閉じる',
    confirm: 'OK',
  },
  ko: {
    button: '대기자 명단에 추가',
    adding: '추가 중...',
    successTitle: '대기자 명단에 등록되었습니다',
    successMessage:
      '{email} 님이 대기자 명단에 추가되었습니다. 오픈하면 서비스를 받으실 수 있도록 알려드리겠습니다.',
    errorTitle: '대기자 명단에 추가하지 못했습니다',
    errorMessage:
      '이메일을 추가하는 중 문제가 발생했습니다. 잠시 후 다시 시도해 주세요.',
    close: '닫기',
    confirm: '확인',
  },
  de: {
    button: 'Auf die Warteliste',
    adding: 'Wird hinzugefügt...',
    successTitle: 'Sie stehen auf der Warteliste',
    successMessage:
      'Wir haben {email} zu unserer Warteliste hinzugefügt. Wir benachrichtigen Sie bei der Eröffnung, damit Sie unsere Services genießen können.',
    errorTitle: 'Beitritt zur Warteliste fehlgeschlagen',
    errorMessage:
      'Beim Hinzufügen Ihrer E-Mail ist ein Problem aufgetreten. Bitte versuchen Sie es gleich noch einmal.',
    close: 'Schließen',
    confirm: 'Verstanden',
  },
  ru: {
    button: 'В список ожидания',
    adding: 'Добавление...',
    successTitle: 'Вы в списке ожидания',
    successMessage:
      'Мы добавили {email} в список ожидания. Мы сообщим вам об открытии, чтобы вы могли прийти и воспользоваться нашими услугами.',
    errorTitle: 'Не удалось добавить в список ожидания',
    errorMessage:
      'При добавлении вашей почты произошла ошибка. Пожалуйста, попробуйте ещё раз чуть позже.',
    close: 'Закрыть',
    confirm: 'Понятно',
  },
}
