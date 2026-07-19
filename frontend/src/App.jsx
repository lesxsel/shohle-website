import React, { useState, useEffect } from 'react';
import axios from 'axios';
import './Header.css';

function App() {
  // Навигация между тремя главными экранами: 'home', 'gallery', 'catalog'
  const [currentPage, setCurrentPage] = useState('home');
  // Хранит выбранную папку внутри каталога (например, 'Плиссе')
  const [selectedCategory, setSelectedCategory] = useState(null);

  // Константы примерщика и калькулятора штор
  const [selectedColor, setSelectedColor] = useState('orange');
  const [width, setWidth] = useState(60);
  const [height, setHeight] = useState(140);
  const [fabricType, setFabricType] = useState('standard');

    // Найти блок состояния модалки и дописать туда адрес:

  const [address, setAddress] = useState(''); // НОВОЕ СОСТОЯНИЕ ДЛЯ АДРЕСА



  // Управление всплывающими окнами
  const [isModalOpen, setIsModalOpen] = useState(false);
  const [phoneNumber, setPhoneNumber] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [isSuccess, setIsSuccess] = useState(false);

  // Списки данных из SQLite базы
  const [catalogItems, setCatalogItems] = useState([]);
  const [galleryImages, setGalleryImages] = useState([]);
  const [selectedImage, setSelectedImage] = useState(null);
  
  // Режим скрытого администратора
  const [isAdmin, setIsAdmin] = useState(false);

  // Переменные формы добавления тканей в каталог
  const [newTitle, setNewTitle] = useState('');
  const [newCode, setNewCode] = useState('');
  const [newPrice, setNewPrice] = useState('');
  const [newCat, setNewCat] = useState('Плиссе');
  const [newCatalogFile, setNewCatalogFile] = useState(null);
  
  // Переменная формы добавления фото в чистую галерею
  const [newGalleryFile, setNewGalleryFile] = useState(null);
  // Функция проверки секретного пароля на солнышке
  const handleAdminLogin = () => {
    const password = prompt('Введите пароль администратора:');
    if (password === 'shohle2026') { 
      setIsAdmin(true); 
      alert('Вы зашли в режим управления сайтом!'); 
    } else { 
      alert('Доступ закрыт!'); 
    }
  };

  const handleSendOrder = async (e) => {
    e.preventDefault();
    if (!phoneNumber) return alert('Введите номер телефона!');
    if (!address) return alert('Пожалуйста, введите адрес для выезда замерщика!');
    
    setIsSending(true);
    try {
      const orderData = {
        width: width,
        height: height,
        fabricType: fabricCode,
        color: selectedColor === 'orange' ? 'Оранжевый' : selectedColor === 'grey' ? 'Серый' : selectedColor === 'blue' ? 'Синий' : 'Зеленый',
        price: calculatePrice(),
        phone: phoneNumber,
        address: address // ПЕРЕДАЕМ АДРЕС НА БЭКЕНД
      };
      const response = await axios.post('http://localhost:8000/api/order', orderData);
      if (response.data.success) setIsSuccess(true);
    } catch (error) {
      alert('Ошибка соединения с Python!');
    } finally {
      setIsSending(false);
    }
  };



  // Функция выкачивания всех таблиц из SQLite
  const loadData = async () => {
    try {
      const catRes = await axios.get('http://localhost:8000/api/catalog');
      setCatalogItems(catRes.data);
      const galRes = await axios.get('http://localhost:8000/api/gallery');
      setGalleryImages(galRes.data);
    } catch (err) { 
      console.error("Ошибка сети с сервером Python:", err); 
    }
  };

  useEffect(() => { loadData(); }, []);

  // Сохранение материала в каталог (SQLite)
  const handleAddCatalog = async (e) => {
    e.preventDefault();
    const formData = new FormData();
    formData.append('title', newTitle); formData.append('code', newCode);
    formData.append('price', newPrice); formData.append('category', newCat);
    formData.append('file', newCatalogFile[0]); // Передаем чистый файл

    try {
      await axios.post('http://localhost:8000/api/catalog', formData);
      alert('Ткань успешно добавлена в каталог!');
      setNewTitle(''); setNewCode(''); setNewPrice(''); setNewCatalogFile(null);
      e.target.reset();
      loadData();
    } catch (err) { alert('Ошибка записи ткани!'); }
  };

  // Сохранение чистого фото готовой работы в Галерею (SQLite)
    // Найти функцию handleAddGallery и заменить её код:
  const handleAddGallery = async (e) => {
    e.preventDefault();
    if (!newGalleryFile) return alert('Пожалуйста, выберите файл фотографии!');

    const formData = new FormData();
    // ВАЖНО: извлекаем самый первый файл [0] из переданного списка
    formData.append('file', newGalleryFile[0]); 

    try {
      await axios.post('http://localhost:8000/api/gallery', formData, {
        headers: { 'Content-Type': 'multipart/form-data' }
      });
      alert('Фото готовой работы успешно добавлено в галерею!');
      setNewGalleryFile(null);
      e.target.reset(); // сбрасываем поле выбора файла на экране
      loadData(); // обновляем сетку чистой галереи
    } catch (err) { 
      console.error(err);
      alert('Ошибка загрузки фотографии! Проверьте, запущен ли сервер Python.'); 
    }
  };


  // Меняем начальное состояние fabricType на обычную строку для поиска кода шторы
  // Можешь найти строку const [fabricType, setFabricType] = useState('standard') 
  // и заменить её на дефолтный код первой ткани, например:
  const [fabricCode, setFabricCode] = useState('PL-01'); 

  // НОВАЯ ИНТЕЛЛЕКТУАЛЬНАЯ ФУНКЦИЯ РАСЧЕТА
  const calculatePrice = () => {
    // Ищем в загруженном каталоге ткань, у которой код совпадает с тем, что ввел пользователь
    const foundCloth = catalogItems.find(
      item => item.code.trim().toLowerCase() === fabricCode.trim().toLowerCase()
    );

    // Если ткань с таким артикулом найдена — берем её цену из базы SQLite
    // Если не найдена — берем базовую дефолтную цену мастера (например, 300 манат)
    let pricePerSquareMeter = foundCloth ? foundCloth.price : 300;

    const widthInMeters = width / 100;
    const heightInMeters = height / 100;
    let area = widthInMeters * heightInMeters;
    if (area < 0.5) area = 0.5; // Минималка за полквадрата

    return Math.round((area * pricePerSquareMeter) + 150); // Конечная формула
  };

  // Вспомогательная функция, чтобы красиво выводить статус ткани под полем ввода
  const getClothStatusText = () => {
    const foundCloth = catalogItems.find(
      item => item.code.trim().toLowerCase() === fabricCode.trim().toLowerCase()
    );
    if (foundCloth) {
      return `✅ Ткань найдена: "${foundCloth.title}" (${foundCloth.category}) — цена ${foundCloth.price} TMT/м²`;
    }
    if (fabricCode === '') {
      return '💡 Введите код ткани для точного расчета цены';
    }
    return '❌ Ткань с таким кодом не найдена (будет рассчитана базовая цена)';
  };

  return (
    <div className="app-container">
      {/* ВЕРХНЯЯ ИНФО-ПАНЕЛЬ */}
      <div className="top-bar">
        <div className="top-bar-left">
          <span className="contact-item">
            <img src="./public/phone.svg" alt="email ŞÖHLE" className="social-icon-img" />
             Прием заявки на замер: <a href="tel:+99365626801">+993 65 626801</a></span>
        </div>
        <div className="top-bar-right">
          <span className="contact-item">
            <img src="./public/email.svg" alt="email ŞÖHLE" className="social-icon-img" />
             shohle_jalyuz@mail.ru</span>
          <div className="social-icons">
  {/* Ссылка на Инстаграм */}
  <a href="https://instagram.com" target="_blank" rel="noreferrer" className="social-link-click">
    <img src="./public/Instagram.svg" alt="Instagram ŞÖHLE" className="social-icon-img" />
  </a>
  
  {/* Ссылка на Тикток (смайлик ноты пока тоже обернем в кликабельную ссылку) */}
  <a href="https://tiktok.com" target="_blank" rel="noreferrer" className="social-link-click">
    <img src="./public/tiktok.svg" alt="TikTok ŞÖHLE" className="social-icon-img" />
  </a>
</div>

        </div>
      </div>

      {/* ШАПКА САЙТА */}
      <header className="main-header">
        <div className="logo-container" onClick={() => { setCurrentPage('home'); setSelectedCategory(null); }} style={{cursor:'pointer'}}>
          <div className="logo-sun" onDoubleClick={handleAdminLogin} style={{cursor:'pointer'}}>☀️</div>
          <div className="logo-text">
            <span className="logo-title">ŞÖHLE</span>
            <span className="logo-subtitle">JALYUZLARY</span>
          </div>
        </div>
        <nav className="nav-menu">
          <button onClick={() => { setCurrentPage('home'); setSelectedCategory(null); }} className={`nav-btn ${currentPage === 'home' ? 'active' : ''}`}>Главная</button>
          <button onClick={() => { setCurrentPage('catalog'); setSelectedCategory(null); }} className={`nav-btn ${currentPage === 'catalog' ? 'active' : ''}`}>Каталог тканей</button>
          <button onClick={() => { setCurrentPage('gallery'); setSelectedCategory(null); }} className={`nav-btn ${currentPage === 'gallery' ? 'active' : ''}`}>Галерея работ</button>
          <a href="#calculator" onClick={() => setCurrentPage('home')} className="nav-btn active-fit">Расчет цены</a>
        </nav>
      </header>
      {/* ЭКРАН 1: ГЛАВНАЯ СТРАНИЦА */}
      {currentPage === 'home' && (
        <>
          {/* БАННЕР */}
          <main className="hero-section">
            <div className="hero-content">
              <span className="hero-badge">🔥 Выезд замерщика по Ашхабаду — бесплатно!</span>
              <h1 className="hero-title">Жалюзи в <span className="highlight">Ашхабаде</span> на заказ</h1>
              <p className="hero-description">По вашим индивидуальным размерам. Изготовление от 3 дней.</p>
            </div>
            <div className="hero-image-container"><img src="./public/jalyuz.png" alt="Жалюзи" className="hero-image" /></div>
          </main>

          {/* ИНТЕРАКТИВНАЯ ПРИМЕРКА
          <section id="fitting" className="fitting-section">
            <div className="fitting-container">
              <div className="fitting-preview">
                <img src="./public/jalyuz.png" alt="Примерка" className="preview-image" style={{filter: selectedColor === 'grey' ? 'grayscale(100%)' : selectedColor === 'blue' ? 'hue-rotate(160deg)' : selectedColor === 'green' ? 'hue-rotate(60deg)' : 'none'}} />
              </div>
              <div className="fitting-controls">
                <h2>Виртуальная примерка штор плиссе</h2>
                <div className="color-picker">
                  <button className="color-btn btn-orange" onClick={() => setSelectedColor('orange')}></button>
                  <button className="color-btn btn-grey" onClick={() => setSelectedColor('grey')}></button>
                  <button className="color-btn btn-blue" onClick={() => setSelectedColor('blue')}></button>
                  <button className="color-btn btn-green" onClick={() => setSelectedColor('green')}></button>
                </div>
              </div>
            </div>
          </section> */}

          {/* КАЛЬКУЛЯТОР СТОИМОСТИ */}
          <section id="calculator" className="calculator-section">
            <div className="calculator-container">
              <h2>Быстрый калькулятор стоимости</h2>
              <div className="calc-grid">
                <div className="calc-inputs">
                                    <div className="input-group">
                    <label>Ширина окна (см):</label>
                    <input type="number" value={width === 0 ? '' : width} onChange={e=>setWidth(e.target.value === '' ? 0 : Number(e.target.value))} onBlur={() => {if (width < 10) setWidth(10)}} />
                  </div>
                  <div className="input-group">
                    <label>Высота окна (см):</label>
                    <input type="number" value={height === 0 ? '' : height} onChange={(e) => setHeight(e.target.value === '' ? 0 : Number(e.target.value))} onBlur={() => {if (height < 10) setHeight(10)}} />
                  </div>
                  
                  {/* НОВОЕ ПОЛЕ ДЛЯ ВВОДА АРТИКУЛА (КОДА) ИЗ БАЗЫ SQLite */}
                                    {/* ПОЛЕ ДЛЯ ВВОДА АРТИКУЛА С АВТОПОДСТАНОВКОЙ ИЗ БАЗЫ SQLite */}
                  <div className="input-group">
                    <label>Код ткани из каталога (например, PL-01):</label>
                    <input 
                      type="text" 
                      placeholder="Начните вводить код..." 
                      value={fabricCode} 
                      onChange={(e) => setFabricCode(e.target.value)} 
                      className="code-calc-input"
                      list="catalog-codes" /* Привязываем поле к списку подсказок ниже */
                      autoComplete="off"   /* Отключаем старую историю браузера, чтобы не мешала */
                    />
                    
                    {/* САМ СПИСОК ПОДСКАЗОК, КОТОРЫЙ ГЕНЕРИРУЕТСЯ ИЗ БАЗЫ ДАННЫХ */}
                    <datalist id="catalog-codes">
                      {catalogItems.map((item) => (
                        <option key={item.id} value={item.code}>
                          {item.title} ({item.category}) — {item.price} TMT
                        </option>
                      ))}
                    </datalist>

                    {/* Вывод подсказки о найденной ткани прямо под полем */}
                    <span className="calc-code-status-msg">{getClothStatusText()}</span>
                  </div>


                </div>
                <div className="calc-result-box">
                  <h3>Ориентировочная стоимость:</h3>
                  <div className="price-display"><span className="price-value">{calculatePrice()}</span> <span className="price-currency">манат</span></div>
                  <button className="btn-primary" onClick={() => setIsModalOpen(true)}>Зафиксировать цену за мной</button>
                </div>
              </div>
            </div>
          </section>

          {/* ТРИ НОМЕРА ТЕЛЕФОНА И КОНТАКТЫ */}
          <section id="contacts" className="contacts-section">
            <div className="contacts-container">
              <h2>Наши контакты</h2>
              <div className="contacts-grid">
                <div className="contacts-card">
                  <h3>Телефоны для связи:</h3>
                  <div className="phones-list">
                    <div className="phone-row"><a href="tel:+99365626801" className="phone-link">+993 65 626801</a></div>
                    <div className="phone-row"><a href="tel:+99365131075" className="phone-link">+993 65 131075</a></div>
                    <div className="phone-row"><a href="tel:+99362388787" className="phone-link">+993 62 388787</a></div>
                  </div>
                </div>
                <div className="contacts-card info-card">
                  <h3>Обслуживание:</h3>
                  <p className="info-text">Бесплатный выезд замерщика с каталогами образцов материалов при оформлении заказа!</p>
                </div>
              </div>
            </div>
          </section>
        </>
      )}
      {/* ЭКРАН 2: ЧИСТАЯ ГАЛЕРЕЯ ГОТОВЫХ РАБОТ */}
      {currentPage === 'gallery' && (
        <section className="gallery-page">
          <div className="gallery-page-container">
            <h2>Галерея наших готовых работ</h2>
            <p className="gallery-page-subtitle">Реальные фотографии установленных жалюзи на объектах у клиентов</p>

            {/* Загрузка фото видна только админу */}
            {isAdmin && (
              <div className="admin-upload-box">
                <h3>📸 Добавить новое чистое фото окна в галерею</h3>
                <form onSubmit={handleAddGallery} className="admin-form">
                  <input type="file" accept="image/*" onChange={e => setNewGalleryFile(e.target.files)} required />
                  <button type="submit" className="btn-primary">Загрузить снимок окна</button>
                </form>
              </div>
            )}

            <div className="gallery-pure-grid">
              {galleryImages.map((img) => (
                <div key={img.id} className="gallery-pure-card" onClick={() => setSelectedImage(img.image_url)}>
                  <img src={img.image_url} alt="Работа мастера" className="pure-image" />
                  {isAdmin && (
                    <button className="delete-btn-corner" onClick={async (e) => { 
                      e.stopPropagation(); 
                      if(window.confirm('Стереть фото из галереи?')) { 
                        await axios.delete(`http://localhost:8000/api/gallery/${img.id}`); 
                        loadData(); 
                      } 
                    }}>×</button>
                  )}
                </div>
              ))}
            </div>
          </div>
        </section>
      )}
      {/* ЭКРАН 3: КАТАЛОГ С ПАПКАМИ КАТЕГОРИЙ */}
      {currentPage === 'catalog' && (
        <section className="gallery-page">
          <div className="gallery-page-container">
            {!selectedCategory ? (
              /* А. СТРАНИЦА ОТОБРАЖЕНИЯ ПАПОК КАТЕГОРИЙ */
              <>
                <h2>Каталог продукции по категориям</h2>
                <p className="gallery-page-subtitle">Выберите интересующий вас вид штор для просмотра доступных образцов тканей:</p>
                <div className="categories-folders-grid">
                  {['Плиссе', 'Зебра', 'Бамбук', 'Ролл шторы'].map((cat) => (
                    <div key={cat} className="folder-card" onClick={() => setSelectedCategory(cat)}>
                      <div className="folder-icon">📁</div>
                      <h3>Жалюзи {cat}</h3>
                      <span>Посмотреть образцы тканей</span>
                    </div>
                  ))}
                </div>
              </>
            ) : (
              /* Б. СТРАНИЦА ТКАНЕЙ ВНУТРИ ОТКРЫТОЙ ПАПКИ */
              <>
                <button className="btn-secondary back-btn" onClick={() => setSelectedCategory(null)}>⬅ Назад к категориям штор</button>
                <h2>Материалы в категории: <span className="highlight-text">{selectedCategory}</span></h2>

                {/* Форма добавления ткани (видна только админу внутри конкретной папки) */}
                {isAdmin && (
                  <div className="admin-upload-box">
                    <h3>➕ Загрузить новую ткань в категорию "{selectedCategory}"</h3>
                    <form onSubmit={handleAddCatalog} className="admin-form">
                      <input type="text" placeholder="Название образца ткани" value={newTitle} onChange={e=>setNewTitle(e.target.value)} required />
                      <input type="text" placeholder="Артикул / Код ткани" value={newCode} onChange={e=>setNewCode(e.target.value)} required />
                      <input type="number" placeholder="Цена за м² (манат)" value={newPrice} onChange={e=>setNewPrice(e.target.value)} required />
                      <input type="file" accept="image/*" onChange={e=>setNewCatalogFile(e.target.files)} required />
                      <button type="submit" className="btn-primary" onClick={() => setNewCat(selectedCategory)}>Внести в SQLite</button>
                    </form>
                  </div>
                )}

                <div className="gallery-grid">
                  {catalogItems.filter(item => item.category === selectedCategory).map((item) => (
                    <div key={item.id} className="gallery-card" onClick={() => setSelectedImage(item.image_url)}>
                      <div className="card-image-wrapper">
                        <img src={item.image_url} alt={item.title} className="card-image" />
                        {isAdmin && (
                          <button className="delete-card-btn" onClick={async (e) => { 
                            e.stopPropagation(); 
                            if(window.confirm('Удалить этот образец ткани из базы данных?')) { 
                              await axios.delete(`http://localhost:8000/api/catalog/${item.id}`); 
                              loadData(); 
                            } 
                          }}>×</button>
                        )}
                      </div>
                                            <div className="card-info">
                        <div className="card-meta-line">
                          <span className="item-code">Код: {item.code}</span>
                          <span className="item-price">{item.price} TMT / м²</span>
                        </div>
                        <h3>{item.title}</h3>
                        
                        {/* НОВАЯ КНОПКА ПЕРЕХОДА К РАСЧЕТУ ЦЕНЫ */}
                        <button 
                          className="btn-primary card-calc-redirect-btn"
                          onClick={(e) => {
                            e.stopPropagation(); // чтобы не открывалось увеличение картинки
                            setFabricCode(item.code); // подставляем код ткани в калькулятор
                            setCurrentPage('home'); // переключаем на главную страницу
                            
                            // Даем React долю секунды на переключение экрана и плавно скроллим к калькулятору
                            setTimeout(() => {
                              const calcSection = document.getElementById('calculator');
                              if (calcSection) {
                                calcSection.scrollIntoView({ behavior: 'smooth' });
                              }
                            }, 100);
                          }}
                        >
                          🧮 Рассчитать стоимость
                        </button>
                      </div>

                    </div>
                  ))}
                </div>
              </>
            )}
          </div>
        </section>
      )}
            {/* МОДАЛЬНОЕ ОКНО ОФОРМЛЕНИЯ ЗАКАЗА (ДЛЯ КАЛЬКУЛЯТОРА И ПРИМЕРЩИКА) */}
      {isModalOpen && (
        <div className="modal-overlay">
          <div className="modal-content">
            <button className="modal-close" onClick={() => setIsModalOpen(false)}>×</button>
            {!isSuccess ? (
              <form onSubmit={handleSendOrder}>
                <h3>Отправка заявки мастеру</h3>
                <p>Выбрана ткань с кодом: <strong>{fabricCode}</strong></p>
                <p>Размеры окна: {width}x{height} см.</p>
                <p className="modal-price">Итоговая стоимость: {calculatePrice()} манат</p>
                
                <div className="input-group">
                  <label>Введите ваш номер телефона:</label>
                  <input 
                    type="tel" 
                    placeholder="+993 65 123456" 
                    value={phoneNumber} 
                    onChange={(e) => setPhoneNumber(e.target.value)} 
                    required 
                  />
                </div>
                <div className="input-group" style={{ marginTop: '15px' }}>
  <label>Адрес доставки / выезда на замер:</label>
  <input 
    type="text" 
    placeholder="Например: г. Ашхабад, ул. Махтумкули, д. 10, кв. 5" 
    value={address} 
    onChange={(e) => setAddress(e.target.value)} 
    required 
  />
</div>

                <button type="submit" className="btn-primary modal-submit-btn" disabled={isSending}>
                  {isSending ? 'Отправка...' : 'Отправить заказ'}
                </button>
              </form>
            ) : (
              <div className="modal-success">
                <div className="success-icon">
                  <img src="./public/Accepted.svg" alt="Успешно" className="success-image" />
                </div>
                <h3>Успешно отправлено!</h3>
                <p>Заявка со всеми параметрами ткани и размерами доставлена в Telegram.</p>
                <button className="btn-primary" onClick={() => { setIsModalOpen(false); setIsSuccess(false); setPhoneNumber(''); setAddress('');}}>Отлично</button>
              </div>
            )}
          </div>
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО ПОЛНОЭКРАННОГО ПРОСМОТРА КАРТИНКИ */}
      {selectedImage && (
        <div className="modal-overlay" onClick={() => setSelectedImage(null)}>
          <div className="modal-image-content">
            <img src={selectedImage} alt="Большое фото" className="full-scaled-image" />
          </div>
        </div>
      )}

      {/* МОДАЛЬНОЕ ОКНО ДЛЯ ПРОСМОТРА БОЛЬШИХ КАРТИНОК */}
      {selectedImage && (
        <div className="modal-overlay" onClick={() => setSelectedImage(null)}>
          <div className="modal-image-content">
            <img src={selectedImage} alt="Большое фото" className="full-scaled-image" />
          </div>
        </div>
      )}
    </div>
  );
}

export default App;
