import { dbService } from '../services/dbService.js';

export const getSettings = async (req, res, next) => {
  try {
    const settings = await dbService.getSettings();
    res.json({
      success: true,
      data: settings
    });
  } catch (err) {
    next(err);
  }
};

export const updateSettings = async (req, res, next) => {
  try {
    const {
      company_name,
      company_address,
      company_phone,
      company_email,
      work_start_time,
      work_end_time,
      grace_period_mins,
      half_day_hours,
      full_day_hours,
      default_monthly_working_days,
      shop_leave_days,
      currency,
      device_api_key
    } = req.body;

    const payload = {
      ...(company_name && { company_name }),
      ...(company_address !== undefined && { company_address }),
      ...(company_phone !== undefined && { company_phone }),
      ...(company_email !== undefined && { company_email }),
      ...(work_start_time && { work_start_time }),
      ...(work_end_time && { work_end_time }),
      ...(grace_period_mins !== undefined && { grace_period_mins: parseInt(grace_period_mins, 10) }),
      ...(half_day_hours !== undefined && { half_day_hours: parseFloat(half_day_hours) }),
      ...(full_day_hours !== undefined && { full_day_hours: parseFloat(full_day_hours) }),
      ...(default_monthly_working_days !== undefined && { default_monthly_working_days: parseInt(default_monthly_working_days, 10) }),
      ...(Array.isArray(shop_leave_days) && { shop_leave_days }),
      ...(currency && { currency }),
      ...(device_api_key && { device_api_key })
    };

    const updated = await dbService.updateSettings(payload);

    res.json({
      success: true,
      message: 'System settings updated successfully',
      data: updated
    });
  } catch (err) {
    next(err);
  }
};
