import express from 'express';
import mongoose from 'mongoose';
import Contact from '../models/Contact.js';
import Contract from '../models/Contract.js';
import Room from '../models/Room.js';
import BoardingHouse from '../models/BoardingHouse.js';
import { protect, authorizeRoles } from '../middleware/authMiddleware.js';

const router = express.Router();

router.post('/', async (req, res) => {
  try {
    const { roomId, fullName, phone, email, message } = req.body;

    if (!roomId || !fullName || !phone) {
      return res.status(400).json({
        message: 'Vui lòng nhập đầy đủ mã phòng (roomId), họ tên và số điện thoại',
      });
    }

    if (!mongoose.Types.ObjectId.isValid(roomId)) {
      return res.status(400).json({ message: 'Mã phòng (roomId) không hợp lệ' });
    }

    const phoneRegex = /^(0|\+84)[0-9]{9,10}$/;
    if (!phoneRegex.test(phone.trim())) {
      return res.status(400).json({ message: 'Số điện thoại không đúng định dạng' });
    }

    const room = await Room.findById(roomId).select('status');
    if (!room) {
      return res.status(404).json({ message: 'Không tìm thấy phòng trọ được chọn' });
    }
    if (room.status !== 'Trống') {
      return res.status(409).json({
        message: 'Phòng này đã có người thuê hoặc hiện không nhận yêu cầu thuê',
      });
    }

    const newContact = await Contact.create({
      roomId,
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email ? email.trim() : '',
      message: message ? message.trim() : '',
    });

    res.status(201).json({
      message: 'Gửi thông tin liên hệ thành công',
      data: newContact,
    });
  } catch (error) {
    if (error.name === 'ValidationError' || error.name === 'CastError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi gửi liên hệ', error: error.message });
  }
});

router.get('/', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const houses = await BoardingHouse.find({ landlordId: req.user._id }).select('_id').lean();
    const houseIds = houses.map((h) => h._id);
    const rooms = await Room.find({ boardingHouseId: { $in: houseIds } }).select('_id').lean();
    const roomIds = rooms.map((r) => r._id);

    const contacts = await Contact.find({ roomId: { $in: roomIds } })
      .populate({
        path: 'roomId',
        select: 'roomNumber status boardingHouseId',
        populate: { path: 'boardingHouseId', select: 'name address' },
      })
      .sort({ createdAt: -1 });

    res.status(200).json(contacts);
  } catch (error) {
    res.status(500).json({ message: 'Lỗi lấy danh sách liên hệ', error: error.message });
  }
});

router.patch('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu liên hệ' });
    }

    const room = await Room.findById(contact.roomId);
    if (!room) {
      return res.status(404).json({ message: 'Không tìm thấy phòng của liên hệ này' });
    }

    const house = await BoardingHouse.findById(room.boardingHouseId);
    if (!house || house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền cập nhật liên hệ này' });
    }

    const { isContacted, status } = req.body;
    const acceptingRequest = status === 'accepted';
    let nextContacted = acceptingRequest ? true : isContacted;
    if (!acceptingRequest && nextContacted === undefined && status !== undefined) {
      if (status === 'contacted') nextContacted = true;
      else if (status === 'pending') nextContacted = false;
      else return res.status(400).json({ message: 'Trạng thái xử lý không hợp lệ' });
    }

    if (typeof nextContacted !== 'boolean') {
      return res.status(400).json({ message: 'Trường isContacted phải là boolean' });
    }

    if (acceptingRequest && !contact.isAccepted) {
      const [activeContract, anotherAcceptedContact] = await Promise.all([
        Contract.exists({ roomId: room._id, status: 'active' }),
        Contact.exists({
          roomId: room._id,
          isAccepted: true,
          _id: { $ne: contact._id },
        }),
      ]);
      if (activeContract) {
        return res.status(409).json({ message: 'Phòng này đã có hợp đồng thuê' });
      }
      if (anotherAcceptedContact) {
        return res.status(409).json({ message: 'Phòng này đã có yêu cầu thuê khác được duyệt' });
      }
      if (!['Trống', 'Đang thuê'].includes(room.status)) {
        return res.status(409).json({ message: 'Phòng hiện không thể xác nhận cho thuê' });
      }

      const updatedRoom = await Room.findOneAndUpdate(
        { _id: room._id, status: room.status, acceptedContactId: null },
        { $set: { status: 'Đang thuê', acceptedContactId: contact._id } },
        { returnDocument: 'after' }
      );
      if (!updatedRoom) {
        return res.status(409).json({
          message: 'Phòng vừa được cập nhật hoặc đã có người được duyệt; hãy tải lại danh sách',
        });
      }
      contact.isAccepted = true;
    }

    contact.isContacted = nextContacted;
    await contact.save();

    res.status(200).json(contact);
  } catch (error) {
    if (error.name === 'CastError' || error.name === 'ValidationError') {
      return res.status(400).json({ message: error.message });
    }
    res.status(500).json({ message: 'Lỗi cập nhật trạng thái liên hệ', error: error.message });
  }
});

router.delete('/:id', protect, authorizeRoles('landlord'), async (req, res) => {
  try {
    const contact = await Contact.findById(req.params.id);
    if (!contact) {
      return res.status(404).json({ message: 'Không tìm thấy yêu cầu liên hệ' });
    }

    const room = await Room.findById(contact.roomId);
    if (!room) {
      return res.status(404).json({ message: 'Không tìm thấy phòng của liên hệ này' });
    }

    const house = await BoardingHouse.findById(room.boardingHouseId);
    if (!house || house.landlordId.toString() !== req.user._id.toString()) {
      return res.status(403).json({ message: 'Bạn không có quyền xóa yêu cầu này' });
    }

    const [activeContract, anotherAcceptedContact] = await Promise.all([
      Contract.exists({ roomId: room._id, status: 'active' }),
      Contact.findOne({
        roomId: room._id,
        isAccepted: true,
        _id: { $ne: contact._id },
      }).select('_id').lean(),
    ]);

    const assignedToAnotherContact =
      room.acceptedContactId && String(room.acceptedContactId) !== String(contact._id);
    let roomStatus = room.status;
    if (
      room.status === 'Đang thuê' &&
      !activeContract &&
      !anotherAcceptedContact &&
      !assignedToAnotherContact
    ) {
      const releasedRoom = await Room.findOneAndUpdate(
        {
          _id: room._id,
          status: 'Đang thuê',
          acceptedContactId: room.acceptedContactId || null,
        },
        { $set: { status: 'Trống', acceptedContactId: null } },
        { returnDocument: 'after' }
      );
      if (!releasedRoom) {
        return res.status(409).json({
          message: 'Trạng thái phòng đã thay đổi, hãy tải lại danh sách trước khi xóa',
        });
      }
      roomStatus = releasedRoom.status;
    } else if (String(room.acceptedContactId) === String(contact._id)) {
      await Room.updateOne(
        { _id: room._id, acceptedContactId: contact._id },
        { $set: { acceptedContactId: anotherAcceptedContact?._id || null } }
      );
    }

    await contact.deleteOne();
    res.status(200).json({ message: 'Đã xóa yêu cầu liên hệ', roomStatus });
  } catch (error) {
    if (error.name === 'CastError') {
      return res.status(400).json({ message: 'Mã yêu cầu liên hệ không hợp lệ' });
    }
    res.status(500).json({ message: 'Lỗi xóa yêu cầu liên hệ', error: error.message });
  }
});

export default router;
