import type { Locale } from './store/useSiteStore'

export type WaitlistCopy = {
  button: string
  buttonNote: string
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
    buttonNote:
      'Join the waitlist for a chance to win one of 30 free trial spots during our trial operation period. Detailed rules will be announced soon. ORA TOUCHEER reserves the right of final interpretation.',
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
    buttonNote:
      '加入候补名单，有机会抽中试业期间 30 位免费体验官名额。活动细则随后公布，最终解释权归 ORA TOUCHEER 所有。',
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
    buttonNote:
      '加入候補名單，有機會抽中試業期間 30 位免費體驗官名額。活動細則隨後公布，最終解釋權歸 ORA TOUCHEER 所有。',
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
    buttonNote:
      'Únete a la lista de espera para tener la oportunidad de ganar una de las 30 plazas de prueba gratuita durante nuestra apertura de prueba. Las bases de la actividad se anunciarán próximamente. ORA TOUCHEER se reserva el derecho de interpretación final.',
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
    buttonNote:
      'Rejoignez la liste d’attente pour tenter de gagner l’une des 30 places d’essai gratuit pendant notre préouverture. Les modalités de l’opération seront annoncées prochainement. ORA TOUCHEER se réserve le droit d’interprétation finale.',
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
    buttonNote:
      'ウェイティングリストに追加すると、プレオープン期間中の無料体験枠（30名様）が抽選で当たるチャンス！キャンペーン詳細は後日発表します。最終的な解釈権は ORA TOUCHEER に帰属します。',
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
    buttonNote:
      '대기자 명단에 추가하면 소프트 오픈 기간 동안 30명에게 주어지는 무료 체험 기회를 추첨으로 받아보실 수 있습니다. 이벤트 세부 내용은 추후 공개됩니다. 최종 해석권은 ORA TOUCHEER에 있습니다.',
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
    buttonNote:
      'Treten Sie der Warteliste bei und sichern Sie sich die Chance auf einen von 30 kostenlosen Testplätzen während unseres Soft Openings. Die Aktionsbedingungen werden in Kürze bekannt gegeben. ORA TOUCHEER behält sich das Recht der abschließenden Auslegung vor.',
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
    buttonNote:
      'Присоединяйтесь к списку ожидания — у вас есть шанс выиграть одно из 30 мест для бесплатного пробного визита в период мягкого открытия. Условия акции будут опубликованы позже. ORA TOUCHEER оставляет за собой право окончательной интерпретации.',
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
