import bcrypt from 'bcryptjs';
import mongoose from 'mongoose';
import User from '../models/User.js';
import Contract from '../models/Contract.js';

const escapeRegex = (str) => str.replace(/[.*+?^${}()|[\]\\]/g, '\\$&');

const formatTenant = (user) => ({
  _id: user._id,
  fullName: user.fullName,
  email: user.email,
  phone: user.phone,
  cccd: user.cccd,
  role: user.role,
  createdAt: user.createdAt,
  updatedAt: user.updatedAt,
});

export const getTenants = async (req, res, next) => {
  try {
    const { search = '' } = req.query;
    const filter = { role: 'tenant' };

    if (search.trim()) {
      const regex = new RegExp(escapeRegex(search.trim()), 'i');
      filter.$or = [
        { fullName: regex },
        { phone: regex },
        { cccd: regex },
        { email: regex },
      ];
    }

    const tenants = await User.find(filter)
      .select('-password')
      .sort({ createdAt: -1 })
      .lean();

    const tenantIds = tenants.map((t) => t._id);
    const activeContracts = await Contract.find({
      tenantId: { $in: tenantIds },
      status: 'active',
    })
      .populate({
        path: 'roomId',
        select: 'roomNumber price status boardingHouseId',
        populate: {
          path: 'boardingHouseId',
          select: 'name address',
        },
      })
      .lean();

    const contractByTenant = new Map();
    for (const contract of activeContracts) {
      contractByTenant.set(String(contract.tenantId), contract);
    }

    const data = tenants.map((tenant) => {
      const activeContract = contractByTenant.get(String(tenant._id)) || null;
      return {
        ...tenant,
        activeContract,
        currentRoom: activeContract?.roomId || null,
      };
    });

    return res.status(200).json({
      success: true,
      count: data.length,
      tenants: data,
    });
  } catch (error) {
    next(error);
  }
};

export const getTenantById = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người thuê không hợp lệ',
      });
    }

    const tenant = await User.findOne({ _id: id, role: 'tenant' })
      .select('-password')
      .lean();

    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người thuê',
      });
    }

    const contracts = await Contract.find({ tenantId: id })
      .populate({
        path: 'roomId',
        select: 'roomNumber price status boardingHouseId',
        populate: {
          path: 'boardingHouseId',
          select: 'name address',
        },
      })
      .sort({ createdAt: -1 })
      .lean();

    const activeContract = contracts.find((c) => c.status === 'active') || null;

    return res.status(200).json({
      success: true,
      tenant: {
        ...tenant,
        activeContract,
        currentRoom: activeContract?.roomId || null,
        contracts,
      },
    });
  } catch (error) {
    next(error);
  }
};

export const createTenant = async (req, res, next) => {
  try {
    const { fullName, email, phone, cccd = '', password } = req.body;

    if (!fullName || !email || !phone) {
      return res.status(400).json({
        success: false,
        message: 'Vui lòng nhập đầy đủ họ tên, email và số điện thoại',
      });
    }

    const rawPassword = password && password.trim() ? password.trim() : '123456';
    if (rawPassword.length < 6) {
      return res.status(400).json({
        success: false,
        message: 'Mật khẩu phải có ít nhất 6 ký tự',
      });
    }

    const normalizedEmail = email.toLowerCase().trim();
    const trimmedPhone = phone.trim();

    const existingUser = await User.findOne({
      $or: [{ email: normalizedEmail }, { phone: trimmedPhone }],
    });

    if (existingUser) {
      const conflictField =
        existingUser.email === normalizedEmail ? 'Email' : 'Số điện thoại';
      return res.status(400).json({
        success: false,
        message: `${conflictField} đã được sử dụng`,
      });
    }

    const hashedPassword = await bcrypt.hash(rawPassword, 10);

    const tenant = await User.create({
      fullName: fullName.trim(),
      email: normalizedEmail,
      phone: trimmedPhone,
      cccd: cccd.trim(),
      password: hashedPassword,
      role: 'tenant',
    });

    return res.status(201).json({
      success: true,
      message: 'Tạo hồ sơ người thuê thành công',
      tenant: formatTenant(tenant),
    });
  } catch (error) {
    next(error);
  }
};

export const updateTenant = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người thuê không hợp lệ',
      });
    }

    const tenant = await User.findOne({ _id: id, role: 'tenant' });
    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người thuê',
      });
    }

    const { fullName, email, phone, cccd, password } = req.body;

    if (email && email.toLowerCase().trim() !== tenant.email) {
      const normalizedEmail = email.toLowerCase().trim();
      const emailExists = await User.findOne({
        email: normalizedEmail,
        _id: { $ne: tenant._id },
      });
      if (emailExists) {
        return res.status(400).json({
          success: false,
          message: 'Email đã được sử dụng bởi tài khoản khác',
        });
      }
      tenant.email = normalizedEmail;
    }

    if (phone && phone.trim() !== tenant.phone) {
      const trimmedPhone = phone.trim();
      const phoneExists = await User.findOne({
        phone: trimmedPhone,
        _id: { $ne: tenant._id },
      });
      if (phoneExists) {
        return res.status(400).json({
          success: false,
          message: 'Số điện thoại đã được sử dụng bởi tài khoản khác',
        });
      }
      tenant.phone = trimmedPhone;
    }

    if (fullName !== undefined) {
      if (!fullName.trim()) {
        return res.status(400).json({
          success: false,
          message: 'Họ tên không được để trống',
        });
      }
      tenant.fullName = fullName.trim();
    }

    if (cccd !== undefined) {
      tenant.cccd = cccd.trim();
    }

    if (password && password.trim()) {
      if (password.trim().length < 6) {
        return res.status(400).json({
          success: false,
          message: 'Mật khẩu mới phải có ít nhất 6 ký tự',
        });
      }
      tenant.password = await bcrypt.hash(password.trim(), 10);
    }

    await tenant.save();

    return res.status(200).json({
      success: true,
      message: 'Cập nhật thông tin người thuê thành công',
      tenant: formatTenant(tenant),
    });
  } catch (error) {
    next(error);
  }
};

export const deleteTenant = async (req, res, next) => {
  try {
    const { id } = req.params;
    if (!mongoose.Types.ObjectId.isValid(id)) {
      return res.status(400).json({
        success: false,
        message: 'ID người thuê không hợp lệ',
      });
    }

    const tenant = await User.findOne({ _id: id, role: 'tenant' });
    if (!tenant) {
      return res.status(404).json({
        success: false,
        message: 'Không tìm thấy người thuê',
      });
    }

    const hasActiveContract = await Contract.exists({
      tenantId: id,
      status: 'active',
    });

    if (hasActiveContract) {
      return res.status(400).json({
        success: false,
        message: 'Không thể xóa người thuê đang có hợp đồng hiệu lực',
      });
    }

    await User.deleteOne({ _id: id });

    return res.status(200).json({
      success: true,
      message: 'Đã xóa người thuê thành công',
    });
  } catch (error) {
    next(error);
  }
};
