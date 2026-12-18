import { useState, useEffect } from 'react';
import { useNavigate } from 'react-router-dom';
import useDebounce from '../hooks/useDebounce';
import RoomCard from '../components/RoomCard';
import { useAuth } from '../context/AuthContext';

const PublicRoomsPage = ({ onSelectRoom }) => {
  const navigate = useNavigate();
  const { isLandlord, token, user } = useAuth();
  const [rooms, setRooms] = useState([]);
  const [roomsReloadKey, setRoomsReloadKey] = useState(0);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState('');
  const [roomDeleteError, setRoomDeleteError] = useState('');
  const [roomDeletingId, setRoomDeletingId] = useState('');
  const [roomReconcileError, setRoomReconcileError] = useState('');
  const [roomReconcileMessage, setRoomReconcileMessage] = useState('');
  const [contactData, setContactData] = useState({ landlordId: null, items: [] });
  const [contactsLoading, setContactsLoading] = useState(false);
  const [contactsError, setContactsError] = useState('');
  const [contactActionError, setContactActionError] = useState('');
  const [contactActionId, setContactActionId] = useState('');
  const [contactsReloadKey, setContactsReloadKey] = useState(0);
  const [roomReconcileKey, setRoomReconcileKey] = useState(0);
  const [searchTerm, setSearchTerm] = useState('');
  const [maxPrice, setMaxPrice] = useState('');
  const [page, setPage] = useState(1);
  const [houseFormOpen, setHouseFormOpen] = useState(false);
  const [houseForm, setHouseForm] = useState({
    name: '',
    address: '',
    description: '',
    roomNumber: '',
    price: '',
    area: '',
  });
  const [pendingHouse, setPendingHouse] = useState(null);
  const [houseSubmitting, setHouseSubmitting] = useState(false);
  const [houseFormMessage, setHouseFormMessage] = useState({ type: '', text: '' });

  const debouncedSearch = useDebounce(searchTerm, 500);
  const itemsPerPage = 6;
  const landlordId = user?._id;
  const contacts =
    isLandlord && contactData.landlordId === landlordId ? contactData.items : [];

  useEffect(() => {
    const fetchRooms = async () => {
      try {
        setLoading(true);
        setError('');
        const response = await fetch('/api/rooms?status=public');
        if (!response.ok) {
          throw new Error('Không thể tải danh sách phòng trọ');
        }
        const data = await response.json();
        setRooms(Array.isArray(data) ? data : data.rooms || []);
      } catch (err) {
        setError(err.message || 'Đã xảy ra lỗi kết nối máy chủ');
      } finally {
        setLoading(false);
      }
    };

    fetchRooms();
  }, [roomsReloadKey]);

  useEffect(() => {
    if (!isLandlord || !token || !landlordId) return undefined;

    const controller = new AbortController();
    const reconcileRoomStatuses = async () => {
      setRoomReconcileError('');
      setRoomReconcileMessage('');

      try {
        const response = await fetch('/api/rooms/reconcile-stale-status', {
          method: 'POST',
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || 'Không thể đồng bộ trạng thái phòng');
        }
        if (controller.signal.aborted) return;

        setRoomsReloadKey((previous) => previous + 1);
        setContactsReloadKey((previous) => previous + 1);
        if (result.resetCount > 0) {
          setRoomReconcileMessage(
            `Đã chuyển ${result.resetCount} phòng không có hợp đồng đang hiệu lực về trạng thái Trống.`
          );
        }
      } catch (err) {
        if (err.name !== 'AbortError') {
          setRoomReconcileError(err.message || 'Không thể đồng bộ trạng thái phòng');
        }
      }
    };

    reconcileRoomStatuses();
    return () => controller.abort();
  }, [isLandlord, landlordId, token, roomReconcileKey]);

  const filteredRooms = rooms.filter((room) => {
    const keyword = debouncedSearch.trim().toLowerCase();
    const matchKeyword =
      !keyword ||
      room.roomNumber?.toLowerCase().includes(keyword) ||
      room.description?.toLowerCase().includes(keyword) ||
      room.boardingHouseId?.name?.toLowerCase().includes(keyword) ||
      room.boardingHouseId?.address?.toLowerCase().includes(keyword);

    const matchPrice = !maxPrice || Number(room.price) <= Number(maxPrice);
    return matchKeyword && matchPrice;
  });

  const totalPages = Math.max(1, Math.ceil(filteredRooms.length / itemsPerPage));
  const paginatedRooms = filteredRooms.slice((page - 1) * itemsPerPage, page * itemsPerPage);

  useEffect(() => {
    if (!isLandlord || !token || !landlordId) return undefined;

    const controller = new AbortController();
    let refreshTimer;

    const loadContacts = async () => {
      setContactsLoading(true);
      setContactsError('');

      try {
        const response = await fetch('/api/contacts', {
          headers: { Authorization: `Bearer ${token}` },
          signal: controller.signal,
        });
        const result = await response.json();
        if (!response.ok) {
          throw new Error(result.message || 'Không thể tải yêu cầu thuê phòng');
        }
        if (!Array.isArray(result)) {
          throw new Error('Dữ liệu yêu cầu thuê phòng không hợp lệ');
        }
        setContactData({ landlordId, items: result });
      } catch (err) {
        if (err.name !== 'AbortError') {
          setContactsError(err.message || 'Không thể tải yêu cầu thuê phòng');
        }
      } finally {
        if (!controller.signal.aborted) {
          setContactsLoading(false);
          refreshTimer = window.setTimeout(loadContacts, 30000);
        }
      }
    };

    loadContacts();
    return () => {
      controller.abort();
      window.clearTimeout(refreshTimer);
    };
  }, [isLandlord, landlordId, token, contactsReloadKey]);

  const handleDeleteContact = async (contact) => {
    const releaseRoomMessage = contact.roomId?.status === 'Đang thuê'
      ? ` Phòng ${contact.roomId.roomNumber || ''} sẽ về Trống nếu không còn hợp đồng đang hiệu lực.`
      : '';
    if (!window.confirm(`Xóa yêu cầu thuê của ${contact.fullName}?${releaseRoomMessage}`)) return;

    setContactActionError('');
    setContactActionId(contact._id);

    try {
      const response = await fetch(`/api/contacts/${contact._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Không thể xóa yêu cầu thuê');
      }

      setContactData((current) => ({
        ...current,
        items: current.items
          .filter((item) => item._id !== contact._id)
          .map((item) =>
            String(item.roomId?._id) === String(contact.roomId?._id)
              ? { ...item, roomId: { ...item.roomId, status: result.roomStatus } }
              : item
          ),
      }));
      if (contact.roomId?._id && result.roomStatus) {
        setRooms((current) =>
          current.map((room) =>
            room._id === contact.roomId._id ? { ...room, status: result.roomStatus } : room
          )
        );
      }
    } catch (err) {
      setContactActionError(err.message || 'Không thể xóa yêu cầu thuê');
    } finally {
      setContactActionId('');
    }
  };

  const handleDeleteRoom = async (room) => {
    if (room.status !== 'Trống') return;
    if (!window.confirm(`Bạn có chắc muốn xóa phòng ${room.roomNumber}?`)) return;

    setRoomDeleteError('');
    setRoomDeletingId(room._id);
    try {
      const response = await fetch(`/api/rooms/${room._id}`, {
        method: 'DELETE',
        headers: { Authorization: `Bearer ${token}` },
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Không thể xóa phòng');
      }

      setRooms((current) => current.filter((item) => item._id !== room._id));
      setPage(1);
    } catch (err) {
      setRoomDeleteError(err.message || 'Không thể xóa phòng');
    } finally {
      setRoomDeletingId('');
    }
  };

  const handleCreateHouse = async (event) => {
    event.preventDefault();
    setHouseFormMessage({ type: '', text: '' });

    const name = houseForm.name.trim();
    const address = houseForm.address.trim();
    const roomNumber = houseForm.roomNumber.trim();
    const price = Number(houseForm.price);
    const area = Number(houseForm.area);
    if ((!pendingHouse && (!name || !address)) || !roomNumber || !houseForm.price || !houseForm.area) {
      setHouseFormMessage({ type: 'error', text: 'Vui lòng nhập đầy đủ tên, địa chỉ, số phòng, giá thuê và diện tích.' });
      return;
    }
    if (!Number.isFinite(price) || price < 0 || !Number.isFinite(area) || area < 1) {
      setHouseFormMessage({ type: 'error', text: 'Giá thuê phải từ 0 trở lên và diện tích phải ít nhất 1 m².' });
      return;
    }

    setHouseSubmitting(true);
    let house = pendingHouse;
    try {
      if (!house) {
        const houseResponse = await fetch('/api/houses', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            name,
            address,
            description: houseForm.description.trim(),
          }),
        });
        house = await houseResponse.json();
        if (!houseResponse.ok) {
          throw new Error(house.message || 'Không thể tạo dãy trọ');
        }
        setPendingHouse(house);
      }

      const roomResponse = await fetch('/api/rooms', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({
          boardingHouseId: house._id,
          roomNumber,
          price,
          area,
        }),
      });
      const roomResult = await roomResponse.json();
      if (!roomResponse.ok) {
        throw new Error(roomResult.message || 'Không thể tạo phòng đầu tiên');
      }

      setPendingHouse(null);
      setHouseForm({ name: '', address: '', description: '', roomNumber: '', price: '', area: '' });
      setHouseFormMessage({
        type: 'success',
        text: `Đã tạo dãy trọ "${house.name}" và phòng ${roomNumber}; phòng mới đã được thêm vào danh sách.`,
      });
      setPage(1);
      setRoomsReloadKey((previous) => previous + 1);
    } catch (err) {
      setHouseFormMessage({
        type: 'error',
        text: house
          ? `Dãy trọ "${house.name}" đã được tạo nhưng chưa tạo được phòng: ${err.message || 'Lỗi không xác định'}. Bấm thử lại để tiếp tục mà không tạo trùng dãy trọ.`
          : err.message || 'Không thể tạo dãy trọ',
      });
    } finally {
      setHouseSubmitting(false);
    }
  };

  const handleResetFilter = () => {
    setSearchTerm('');
    setMaxPrice('');
    setPage(1);
  };

  const handleViewDetail = (id) => {
    if (onSelectRoom) onSelectRoom(id);
    else navigate(`/rooms/${id}`);
  };

  return (
    <main style={{ maxWidth: '1080px', margin: '0 auto', padding: '24px 16px', color: '#111' }}>
      <button
        type="button"
        onClick={() => (window.history.state?.idx > 0 ? navigate(-1) : navigate('/'))}
        style={{
          marginBottom: '16px',
          padding: '6px 14px',
          border: '1px solid #111',
          borderRadius: '4px',
          backgroundColor: '#fff',
          color: '#111',
          cursor: 'pointer',
        }}
      >
        Quay lại
      </button>

      <header style={{ marginBottom: '20px', borderBottom: '1px solid #ddd', paddingBottom: '12px' }}>
        <h1>Danh sách phòng trọ</h1>
        <p style={{ color: '#555' }}>
          Phòng trống có thể gửi yêu cầu thuê; phòng đã có người thuê chỉ xem được trạng thái.
        </p>
      </header>

      {isLandlord && (
        <section
          style={{
            marginBottom: '24px',
            padding: '16px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            backgroundColor: '#fafafa',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ margin: 0 }}>Dãy trọ</h2>
            <button
              type="button"
              onClick={() => setHouseFormOpen((open) => !open)}
              style={{
                padding: '6px 14px',
                border: '1px solid #111',
                borderRadius: '4px',
                backgroundColor: '#fff',
                color: '#111',
                cursor: 'pointer',
              }}
            >
              {houseFormOpen ? 'Đóng' : 'Tạo dãy trọ mới'}
            </button>
          </div>
          {houseFormOpen && (
            <form onSubmit={handleCreateHouse} style={{ display: 'grid', gap: '12px', marginTop: '16px' }}>
              <input
                type="text"
                placeholder="Tên dãy trọ *"
                value={houseForm.name}
                onChange={(event) => setHouseForm((current) => ({ ...current, name: event.target.value }))}
                required
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
              />
              <input
                type="text"
                placeholder="Địa chỉ *"
                value={houseForm.address}
                onChange={(event) => setHouseForm((current) => ({ ...current, address: event.target.value }))}
                required
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
              />
              <textarea
                rows="3"
                placeholder="Mô tả (không bắt buộc)"
                value={houseForm.description}
                disabled={Boolean(pendingHouse)}
                onChange={(event) => setHouseForm((current) => ({ ...current, description: event.target.value }))}
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px', resize: 'vertical' }}
              />
              <input
                type="text"
                placeholder="Số phòng đầu tiên *"
                value={houseForm.roomNumber}
                onChange={(event) => setHouseForm((current) => ({ ...current, roomNumber: event.target.value }))}
                required
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
              />
              <input
                type="number"
                min="0"
                placeholder="Giá thuê mỗi tháng (VNĐ) *"
                value={houseForm.price}
                onChange={(event) => setHouseForm((current) => ({ ...current, price: event.target.value }))}
                required
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
              />
              <input
                type="number"
                min="1"
                step="any"
                placeholder="Diện tích (m²) *"
                value={houseForm.area}
                onChange={(event) => setHouseForm((current) => ({ ...current, area: event.target.value }))}
                required
                style={{ padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
              />
              {houseFormMessage.text && (
                <p style={{ margin: 0, color: houseFormMessage.type === 'error' ? '#b00020' : '#166534' }}>
                  {houseFormMessage.text}
                </p>
              )}
              <button
                type="submit"
                disabled={houseSubmitting}
                style={{
                  justifySelf: 'start',
                  padding: '6px 14px',
                  border: '1px solid #111',
                  borderRadius: '4px',
                  backgroundColor: '#fff',
                  color: '#111',
                  cursor: houseSubmitting ? 'not-allowed' : 'pointer',
                }}
              >
                {houseSubmitting ? 'Đang tạo...' : pendingHouse ? 'Thử tạo phòng lại' : 'Tạo dãy trọ và phòng'}
              </button>
            </form>
          )}
        </section>
      )}

      {isLandlord && (
        <section
          style={{
            marginBottom: '24px',
            padding: '16px',
            border: '1px solid #ddd',
            borderRadius: '8px',
            backgroundColor: '#fafafa',
          }}
        >
          <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', gap: '12px' }}>
            <h2 style={{ margin: 0 }}>Yêu cầu thuê phòng</h2>
            <button
              type="button"
              onClick={() => setRoomReconcileKey((previous) => previous + 1)}
              disabled={contactsLoading}
            >
              {contactsLoading ? 'Đang tải...' : 'Tải lại'}
            </button>
          </div>
          {roomReconcileError && <p style={{ color: '#b00020' }}>{roomReconcileError}</p>}
          {roomReconcileMessage && <p>{roomReconcileMessage}</p>}
          {contactsLoading && contacts.length === 0 && <p>Đang tải yêu cầu thuê phòng...</p>}
          {contactsError && <p style={{ color: '#b00020' }}>{contactsError}</p>}
          {contactActionError && <p style={{ color: '#b00020' }}>{contactActionError}</p>}
          {!contactsLoading && !contactsError && contacts.length === 0 && (
            <p>Chưa có yêu cầu thuê phòng nào.</p>
          )}
          {contacts.length > 0 && (
            <div style={{ display: 'grid', gap: '12px', marginTop: '16px' }}>
              {contacts.map((contact) => {
                const room = contact.roomId;
                return (
                  <article
                    key={contact._id}
                    style={{
                      padding: '12px',
                      border: '1px solid #ddd',
                      borderRadius: '6px',
                      backgroundColor: '#fff',
                    }}
                  >
                    <div
                      style={{
                        display: 'flex',
                        justifyContent: 'space-between',
                        alignItems: 'center',
                        gap: '12px',
                        flexWrap: 'wrap',
                      }}
                    >
                      <p style={{ margin: 0 }}>
                        <strong>{contact.fullName}</strong>
                        {room?.roomNumber ? ` — Phòng ${room.roomNumber}` : ' — Phòng không còn tồn tại'}
                      </p>
                      <div style={{ display: 'flex', gap: '8px' }}>
                        <button
                          type="button"
                          onClick={() => handleDeleteContact(contact)}
                          disabled={Boolean(contactActionId)}
                        >
                          {contactActionId === contact._id ? 'Đang xử lý...' : 'Xóa'}
                        </button>
                      </div>
                    </div>
                    {room?.boardingHouseId?.name && (
                      <p>
                        {room.boardingHouseId.name}
                        {room.boardingHouseId.address ? ` — ${room.boardingHouseId.address}` : ''}
                      </p>
                    )}
                    <p>Số điện thoại: {contact.phone}</p>
                    {contact.email && <p>Email: {contact.email}</p>}
                    <p>Lời nhắn: {contact.message || 'Không có lời nhắn'}</p>
                    <p>
                      Trạng thái:{' '}
                      {contact.isContacted ? 'Đã liên hệ' : 'Chưa liên hệ'}
                      {contact.createdAt ? ` · ${new Date(contact.createdAt).toLocaleString('vi-VN')}` : ''}
                    </p>
                  </article>
                );
              })}
            </div>
          )}
        </section>
      )}

      <section
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          gap: '12px',
          marginBottom: '24px',
          padding: '16px',
          border: '1px solid #ddd',
          borderRadius: '8px',
          backgroundColor: '#fafafa',
        }}
      >
        <input
          type="text"
          placeholder="Tìm theo số phòng, dãy trọ, địa chỉ..."
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setPage(1);
          }}
          style={{ flex: '1 1 240px', padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <input
          type="number"
          placeholder="Giá tối đa (VNĐ)..."
          value={maxPrice}
          onChange={(e) => {
            setMaxPrice(e.target.value);
            setPage(1);
          }}
          style={{ flex: '1 1 180px', padding: '8px 12px', border: '1px solid #ccc', borderRadius: '4px' }}
        />

        <button
          type="button"
          onClick={handleResetFilter}
          style={{
            padding: '8px 16px',
            border: '1px solid #111',
            borderRadius: '4px',
            backgroundColor: '#fff',
            color: '#111',
            cursor: 'pointer',
          }}
        >
          Đặt lại
        </button>
      </section>

      {loading && <p>Đang tải danh sách phòng...</p>}
      {error && <p style={{ color: '#b00020' }}>{error}</p>}
      {roomDeleteError && <p style={{ color: '#b00020' }}>{roomDeleteError}</p>}
      {!loading && !error && paginatedRooms.length === 0 && <p>Không tìm thấy phòng trọ nào phù hợp.</p>}

      {!loading && !error && paginatedRooms.length > 0 && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
            {paginatedRooms.map((room) => {
              const canDelete =
                isLandlord &&
                Boolean(landlordId) &&
                String(room.boardingHouseId?.landlordId) === String(landlordId);
              return (
                <RoomCard
                  key={room._id}
                  room={room}
                  onViewDetail={handleViewDetail}
                  onDelete={handleDeleteRoom}
                  canDelete={canDelete}
                  deleting={roomDeletingId === room._id}
                />
              );
            })}
        </section>
      )}

      {!loading && totalPages > 1 && (
        <div style={{ display: 'flex', justifyContent: 'center', gap: '12px', marginTop: '24px' }}>
          <button
            type="button"
            disabled={page === 1}
            onClick={() => setPage((prev) => Math.max(1, prev - 1))}
            style={{ padding: '6px 14px', border: '1px solid #111', backgroundColor: '#fff', cursor: 'pointer' }}
          >
            Trang trước
          </button>
          <span style={{ alignSelf: 'center' }}>{`Trang ${page} / ${totalPages}`}</span>
          <button
            type="button"
            disabled={page === totalPages}
            onClick={() => setPage((prev) => Math.min(totalPages, prev + 1))}
            style={{ padding: '6px 14px', border: '1px solid #111', backgroundColor: '#fff', cursor: 'pointer' }}
          >
            Trang sau
          </button>
        </div>
      )}
    </main>
  );
};

export default PublicRoomsPage;
