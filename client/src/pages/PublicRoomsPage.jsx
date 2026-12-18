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
            `Đã chuyển ${result.resetCount} phòng không có hợp đồng hoặc yêu cầu được duyệt về trạng thái Trống.`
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

  const handleConfirmContact = async (contact) => {
    setContactActionError('');
    setContactActionId(contact._id);

    try {
      const response = await fetch(`/api/contacts/${contact._id}`, {
        method: 'PATCH',
        headers: {
          'Content-Type': 'application/json',
          Authorization: `Bearer ${token}`,
        },
        body: JSON.stringify({ status: 'accepted' }),
      });
      const result = await response.json();
      if (!response.ok) {
        throw new Error(result.message || 'Không thể xác nhận yêu cầu thuê');
      }

      setContactData((current) => ({
        ...current,
        items: current.items.map((item) => {
          const sameRoom = String(item.roomId?._id) === String(contact.roomId?._id);
          return {
            ...item,
            ...(sameRoom ? { roomId: { ...item.roomId, status: 'Đang thuê' } } : {}),
            ...(item._id === result._id ? { isAccepted: true, isContacted: true } : {}),
          };
        }),
      }));
      const roomId = contact.roomId?._id;
      setRooms((current) =>
        current.map((room) => (room._id === roomId ? { ...room, status: 'Đang thuê' } : room))
      );
    } catch (err) {
      setContactActionError(err.message || 'Không thể xác nhận yêu cầu thuê');
    } finally {
      setContactActionId('');
    }
  };

  const handleDeleteContact = async (contact) => {
    const releaseRoomMessage = contact.roomId?.status === 'Đang thuê'
      ? ` Phòng ${contact.roomId.roomNumber || ''} sẽ về Trống nếu không còn hợp đồng đang hiệu lực hoặc yêu cầu đã duyệt khác.`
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
                const roomHasAcceptedContact = contacts.some(
                  (item) =>
                    item.isAccepted &&
                    String(item.roomId?._id) === String(room?._id)
                );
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
                          onClick={() => handleConfirmContact(contact)}
                          disabled={
                            Boolean(contactActionId) ||
                            contact.isAccepted ||
                            roomHasAcceptedContact ||
                            !['Trống', 'Đang thuê'].includes(room?.status)
                          }
                        >
                          {contactActionId === contact._id
                            ? 'Đang xử lý...'
                            : contact.isAccepted
                              ? 'Đã duyệt'
                              : roomHasAcceptedContact
                                ? 'Phòng đã được duyệt'
                                : ['Trống', 'Đang thuê'].includes(room?.status)
                                  ? 'Duyệt'
                                  : 'Phòng không nhận thuê'}
                        </button>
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
                      {contact.isAccepted
                        ? 'Đã xác nhận thuê'
                        : contact.isContacted
                          ? 'Đã liên hệ'
                          : 'Chưa liên hệ'}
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
      {!loading && !error && paginatedRooms.length === 0 && <p>Không tìm thấy phòng trọ nào phù hợp.</p>}

      {!loading && !error && paginatedRooms.length > 0 && (
        <section
          style={{
            display: 'grid',
            gridTemplateColumns: 'repeat(auto-fill, minmax(280px, 1fr))',
            gap: '16px',
          }}
        >
          {paginatedRooms.map((room) => (
            <RoomCard key={room._id} room={room} onViewDetail={handleViewDetail} />
          ))}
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
