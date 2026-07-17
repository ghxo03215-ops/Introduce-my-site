import { useEffect, useState } from 'react'
import { onAuthStateChanged, signInWithEmailAndPassword, signOut } from 'firebase/auth'
import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
} from 'firebase/firestore'
import { auth, db } from './lib/firebase.js'
import './App.css'

const keywords = ['INFJ', 'ENTP', '노력형', '성실함', '재미있는']

const nowItems = [
  {
    title: 'Flutter',
    text: '아이디어를 바로 손에 잡히는 화면으로 옮기는 방법을 배우고 있습니다.',
  },
  {
    title: '오월의 청춘',
    text: '사람의 마음이 움직이는 장면과 대사를 오래 곱씹고 있습니다.',
  },
  {
    title: '취업',
    text: '꾸준함과 소통 방식을 실제 팀에서 증명할 준비를 하고 있습니다.',
  },
]

const styleItems = [
  '처음부터 답을 단정하기보다 질문으로 방향을 맞춥니다.',
  '말로만 설명하지 않고 작은 화면이나 메모로 같이 확인합니다.',
  '재미있게 접근하되 약속한 일은 끝까지 챙깁니다.',
  '혼자 빠르게 가는 것보다 함께 이해하는 속도를 중요하게 봅니다.',
]

const rhythmItems = [
  {
    step: '생각',
    text: '무엇을 만들지보다 누가 왜 필요로 하는지 먼저 적습니다.',
  },
  {
    step: '메모',
    text: '흩어진 생각을 짧은 문장과 체크리스트로 정리합니다.',
  },
  {
    step: '화면',
    text: '대화에서 나온 기준을 작게 구현해 보고 다시 이야기합니다.',
  },
]

function App() {
  const [user, setUser] = useState(null)
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [authMessage, setAuthMessage] = useState('')
  const [isSubmitting, setIsSubmitting] = useState(false)
  const [entries, setEntries] = useState([])
  const [guestbookMessage, setGuestbookMessage] = useState('')
  const [guestbookStatus, setGuestbookStatus] = useState('')
  const [isSavingEntry, setIsSavingEntry] = useState(false)

  useEffect(() => {
    return onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser)
      setAuthMessage('')
    })
  }, [])

  useEffect(() => {
    const entriesQuery = query(
      collection(db, 'guestbookEntries'),
      orderBy('createdAt', 'desc'),
      limit(20),
    )

    return onSnapshot(
      entriesQuery,
      (snapshot) => {
        setEntries(snapshot.docs.map((entryDoc) => ({
          id: entryDoc.id,
          ...entryDoc.data(),
        })))
        setGuestbookStatus('')
      },
      () => {
        setGuestbookStatus('방명록을 불러오지 못했습니다. Firestore 규칙과 프로젝트 설정을 확인해 주세요.')
      },
    )
  }, [])

  const handleLogin = async (event) => {
    event.preventDefault()
    setIsSubmitting(true)
    setAuthMessage('')

    try {
      await signInWithEmailAndPassword(auth, email, password)
      setPassword('')
    } catch {
      setAuthMessage('로그인에 실패했습니다. Firebase Auth에 등록된 실습용 이메일과 비밀번호를 확인해 주세요.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleLogout = async () => {
    setIsSubmitting(true)
    setAuthMessage('')

    try {
      await signOut(auth)
      setEmail('')
      setPassword('')
    } catch {
      setAuthMessage('로그아웃에 실패했습니다. 잠시 후 다시 시도해 주세요.')
    } finally {
      setIsSubmitting(false)
    }
  }

  const handleCreateEntry = async (event) => {
    event.preventDefault()

    if (!user) {
      setGuestbookStatus('로그인 후 방명록을 남길 수 있습니다.')
      return
    }

    const trimmedMessage = guestbookMessage.trim()

    if (!trimmedMessage) {
      setGuestbookStatus('메시지를 입력해 주세요.')
      return
    }

    if (trimmedMessage.length > 300) {
      setGuestbookStatus('메시지는 300자 이내로 작성해 주세요.')
      return
    }

    setIsSavingEntry(true)
    setGuestbookStatus('')

    try {
      await addDoc(collection(db, 'guestbookEntries'), {
        message: trimmedMessage,
        uid: user.uid,
        createdAt: serverTimestamp(),
      })
      setGuestbookMessage('')
    } catch {
      setGuestbookStatus('메시지를 저장하지 못했습니다. Firestore 규칙과 로그인 상태를 확인해 주세요.')
    } finally {
      setIsSavingEntry(false)
    }
  }

  const handleDeleteEntry = async (entry) => {
    if (!user || entry.uid !== user.uid) {
      setGuestbookStatus('내가 쓴 글만 삭제할 수 있습니다.')
      return
    }

    setGuestbookStatus('')

    try {
      await deleteDoc(doc(db, 'guestbookEntries', entry.id))
    } catch {
      setGuestbookStatus('메시지를 삭제하지 못했습니다. Firestore 규칙과 로그인 상태를 확인해 주세요.')
    }
  }

  const formatEntryDate = (createdAt) => {
    if (!createdAt?.toDate) {
      return '방금 전'
    }

    return new Intl.DateTimeFormat('ko-KR', {
      dateStyle: 'medium',
      timeStyle: 'short',
    }).format(createdAt.toDate())
  }

  return (
    <div className="site-shell">
      <header className="topbar" aria-label="사이트 상단">
        <a className="brand" href="#hero" aria-label="황호태 소개 첫 화면으로 이동">
          <span className="brand-mark" aria-hidden="true">ㅎ</span>
          <span>황호태</span>
        </a>
        <nav className="nav-links" aria-label="주요 섹션">
          <a href="#about">About</a>
          <a href="#now">Now</a>
          <a href="#style">Style</a>
          <a href="#contact">Contact</a>
          <a href="#guestbook">Guestbook</a>
        </nav>
      </header>

      <main>
        <section className="hero-section" id="hero">
          <div className="hero-copy">
            <p className="eyebrow">강남대학교, 용인시</p>
            <h1>
              사람들과 소통하는 개발자,
              <br />
              황호태입니다.
            </h1>
            <p className="hero-text">
              개발 기술만 앞세우기보다 대화, 메모, 작은 화면을 오가며 생각을 맞춰 가는 사람입니다.
              성실하게 쌓고, 재미있게 풀고, 함께 이해되는 결과를 만들고 싶습니다.
            </p>
            <div className="hero-actions" aria-label="연락과 소개 링크">
              <a className="button primary" href="https://www.instagram.com/hotae_321/" target="_blank" rel="noreferrer">
                Instagram으로 연락
              </a>
              <a className="button secondary" href="#about">더 알아보기</a>
            </div>
          </div>

          <figure className="hero-visual">
            <img
              src="/hero-workflow.png"
              alt="메모, 화면, 대화 흐름을 상징하는 어두운 작업 공간 이미지"
            />
            <figcaption>실제 얼굴 사진 대신, 생각이 화면과 대화로 이어지는 작업 흐름을 표현했습니다.</figcaption>
          </figure>
        </section>

        <section className="section about-grid" id="about" aria-labelledby="about-title">
          <div>
            <p className="section-label">About</p>
            <h2 id="about-title">이 사이트는 개발자가 아닌 황호태라는 사람을 보여줍니다.</h2>
          </div>
          <div className="about-copy">
            <p>
              저는 조용히 관찰하는 면과 활발하게 아이디어를 던지는 면을 함께 가지고 있습니다.
              그래서 사람의 말과 분위기를 먼저 읽고, 필요할 때는 직접 질문하며 흐름을 바꿉니다.
            </p>
            <p>
              노력형이라는 말을 좋아합니다. 한번에 완벽한 사람이기보다, 어제보다 조금 더 분명하게
              말하고 만들기 위해 꾸준히 손을 움직이는 사람에 가깝기 때문입니다.
            </p>
            <ul className="keyword-list" aria-label="나를 설명하는 키워드">
              {keywords.map((keyword) => (
                <li key={keyword}>{keyword}</li>
              ))}
            </ul>
          </div>
        </section>

        <section className="section" id="now" aria-labelledby="now-title">
          <div className="section-heading">
            <p className="section-label">Now</p>
            <h2 id="now-title">요즘 집중하는 것</h2>
          </div>
          <div className="panel-grid">
            {nowItems.map((item) => (
              <article className="panel" key={item.title}>
                <span className="status-dot" aria-hidden="true"></span>
                <h3>{item.title}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="section split-section" id="style" aria-labelledby="style-title">
          <div>
            <p className="section-label">Style</p>
            <h2 id="style-title">제가 좋아하는 방식</h2>
          </div>
          <ul className="style-list">
            {styleItems.map((item) => (
              <li key={item}>
                <span aria-hidden="true">•</span>
                <p>{item}</p>
              </li>
            ))}
          </ul>
        </section>

        <section className="section" id="rhythm" aria-labelledby="rhythm-title">
          <div className="section-heading">
            <p className="section-label">Rhythm</p>
            <h2 id="rhythm-title">생각, 메모, 화면으로 이어지는 흐름</h2>
          </div>
          <div className="rhythm-line" aria-label="작업 흐름">
            {rhythmItems.map((item, index) => (
              <article className="rhythm-step" key={item.step}>
                <span className="step-number">{String(index + 1).padStart(2, '0')}</span>
                <h3>{item.step}</h3>
                <p>{item.text}</p>
              </article>
            ))}
          </div>
        </section>

        <section className="contact-section" id="contact" aria-labelledby="contact-title">
          <div>
            <p className="section-label">Contact</p>
            <h2 id="contact-title">대화가 필요한 일이 있다면 Instagram으로 연락 주세요.</h2>
          </div>
          <a className="button primary" href="https://www.instagram.com/hotae_321/" target="_blank" rel="noreferrer">
            @hotae_321
          </a>
        </section>

        <section className="guestbook-section" id="guestbook" aria-labelledby="guestbook-title">
          <div className="guestbook-copy">
            <p className="section-label">Guestbook</p>
            <h2 id="guestbook-title">방명록은 이메일 로그인부터 천천히 열어 둡니다.</h2>
            <p>
              로그인한 사람만 짧은 메시지를 남길 수 있고, 최신 글이 먼저 보입니다.
            </p>
          </div>

          <div className="guestbook-stack">
            <div className="auth-panel">
              {user ? (
                <div className="signed-in-box">
                  <p className="auth-label">로그인된 실습용 이메일</p>
                  <p className="signed-in-email">{user.email}</p>
                  <button className="button secondary" type="button" onClick={handleLogout} disabled={isSubmitting}>
                    로그아웃
                  </button>
                </div>
              ) : (
                <form className="login-form" onSubmit={handleLogin}>
                  <label>
                    이메일
                    <input
                      type="email"
                      value={email}
                      onChange={(event) => setEmail(event.target.value)}
                      autoComplete="email"
                      required
                    />
                  </label>
                  <label>
                    비밀번호
                    <input
                      type="password"
                      value={password}
                      onChange={(event) => setPassword(event.target.value)}
                      autoComplete="current-password"
                      required
                    />
                  </label>
                  <button className="button primary" type="submit" disabled={isSubmitting}>
                    {isSubmitting ? '확인 중' : '이메일로 로그인'}
                  </button>
                </form>
              )}
              {authMessage && <p className="auth-message" role="status">{authMessage}</p>}
            </div>

            {user && (
              <form className="entry-form" onSubmit={handleCreateEntry}>
                <label htmlFor="guestbook-message">메시지</label>
                <textarea
                  id="guestbook-message"
                  maxLength="300"
                  value={guestbookMessage}
                  onChange={(event) => setGuestbookMessage(event.target.value)}
                  placeholder="짧은 인사를 남겨 주세요."
                  required
                />
                <div className="entry-form-footer">
                  <span>{guestbookMessage.length}/300</span>
                  <button className="button primary" type="submit" disabled={isSavingEntry}>
                    {isSavingEntry ? '등록 중' : '메시지 등록'}
                  </button>
                </div>
              </form>
            )}

            {guestbookStatus && <p className="auth-message" role="status">{guestbookStatus}</p>}

            <div className="entry-list" aria-label="방명록 최신 글">
              {entries.length > 0 ? (
                entries.map((entry) => (
                  <article className="entry-card" key={entry.id}>
                    <div>
                      <p>{entry.message}</p>
                      <span>{formatEntryDate(entry.createdAt)}</span>
                    </div>
                    {user?.uid === entry.uid && (
                      <button className="entry-delete" type="button" onClick={() => handleDeleteEntry(entry)}>
                        삭제
                      </button>
                    )}
                  </article>
                ))
              ) : (
                <p className="empty-entries">아직 남겨진 메시지가 없습니다.</p>
              )}
            </div>
          </div>
        </section>
      </main>
    </div>
  )
}

export default App
