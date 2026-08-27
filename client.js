window.__ModuleLoader__.load({
  id: 'dsh-manual-voice-input-plugin',
  factory: (require) => {
    const module = { exports: {} }
    const { createElement, useEffect, useRef, useState } = require('react')

    function MicrophoneIcon({ listening }) {
      return createElement(
        'svg',
        {
          viewBox: '0 0 24 24',
          width: 18,
          height: 18,
          fill: 'none',
          stroke: 'currentColor',
          strokeWidth: 2,
          strokeLinecap: 'round',
          strokeLinejoin: 'round',
          'aria-hidden': true,
        },
        createElement('rect', { x: 9, y: 2, width: 6, height: 12, rx: 3 }),
        createElement('path', { d: 'M5 10a7 7 0 0 0 14 0' }),
        createElement('path', { d: 'M12 17v5' }),
        createElement('path', { d: 'M8 22h8' }),
        listening
          ? createElement('circle', {
              cx: 19,
              cy: 5,
              r: 3,
              fill: '#ef4444',
              stroke: 'none',
            })
          : null,
      )
    }

    function VoiceInputButton({ input, setDraft, notify }) {
      const recognitionRef = useRef(null)
      const [listening, setListening] = useState(false)

      useEffect(
        () => () => {
          recognitionRef.current?.abort()
        },
        [],
      )

      const toggle = () => {
        if (listening) {
          recognitionRef.current?.stop()
          return
        }

        const Recognition =
          window.SpeechRecognition ?? window.webkitSpeechRecognition
        if (Recognition === undefined) {
          notify(
            'error',
            'Voice input is not supported in this browser. Try Google Chrome.',
          )
          return
        }

        const recognition = new Recognition()
        recognition.lang = 'en-IN'
        recognition.interimResults = false
        recognition.continuous = false

        recognition.onstart = () => {
          setListening(true)
        }
        recognition.onend = () => {
          setListening(false)
          recognitionRef.current = null
        }
        recognition.onerror = (event) => {
          notify('error', `Voice input failed: ${event.error}`)
        }
        recognition.onresult = (event) => {
          const transcript = event.results[0]?.[0]?.transcript?.trim()
          if (transcript === undefined || transcript === '') return
          const separator = input.draft.trim() === '' ? '' : ' '
          setDraft(`${input.draft}${separator}${transcript}`)
        }

        recognitionRef.current = recognition
        recognition.start()
      }

      return createElement(
        'button',
        {
          type: 'button',
          onClick: toggle,
          title: listening
            ? 'Stop manual voice input'
            : 'Start manual voice input',
          'aria-label': listening
            ? 'Stop manual voice input'
            : 'Start manual voice input',
          'aria-pressed': listening,
          style: {
            width: 32,
            height: 32,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            border: 0,
            borderRadius: 8,
            background: listening ? 'rgba(239, 68, 68, 0.14)' : 'transparent',
            color: listening ? '#ef4444' : '#2563eb',
            cursor: 'pointer',
          },
        },
        createElement(MicrophoneIcon, { listening }),
      )
    }

    function apply(ctx) {
      ctx.slots.inject('conversation.input.right', () =>
        ctx.slots.register(
          {
            name: 'conversation.input.right',
            id: 'manual-voice-input',
            order: 20,
            inject: (sessionId) => {
              const sessionContext = ctx.sessions.scope(sessionId)
              if (sessionContext === undefined) {
                throw new Error(
                  `manual voice input: session "${sessionId}" resolved no scope`,
                )
              }
              const conversation = sessionContext.get('conversation')
              if (conversation === undefined) {
                throw new Error('manual voice input: conversation service unavailable')
              }
              const input = conversation.input.for(sessionContext)
              return {
                input,
                setDraft: (text) => {
                  input.setDraft(text)
                },
                notify: (level, text) => {
                  input.notify(level, text)
                },
              }
            },
          },
          VoiceInputButton,
        ),
      )
    }

    module.exports.name = 'manual-voice-input-plugin'
    module.exports.inject = ['slots', 'sessions']
    module.exports.apply = apply
    return module.exports
  },
})
