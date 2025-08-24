/**
 * 金额格式化工具函数
 * 数据库存储单位：万元
 * 前端显示单位：万元
 */

/**
 * 直接显示数据库中的金额（万元）
 * @param amount 金额（万元）
 * @returns 格式化后的金额字符串，如 "52万元"
 */
export const formatAmountToWan = (amount?: number): string => {
  if (amount === undefined || amount === null) {
    return '-';
  }
  
  // 如果是整数，不显示小数点
  if (amount % 1 === 0) {
    return `${amount}万元`;
  }
  
  // 保留2位小数，去掉末尾的0
  return `${parseFloat(amount.toFixed(2))}万元`;
};

// 注意：数据库现在直接存储万元，不需要转换函数

/**
 * 格式化毛利率显示
 * @param rate 毛利率（小数形式，如0.7表示70%）
 * @returns 格式化后的毛利率字符串，如 "70%"
 */
export const formatGrossProfitRate = (rate?: number): string => {
  if (rate === undefined || rate === null) {
    return '-';
  }
  
  // 转换为百分比
  const percentage = rate * 100;
  
  // 如果是整数，不显示小数点
  if (percentage % 1 === 0) {
    return `${percentage}%`;
  }
  
  // 保留1位小数
  return `${percentage.toFixed(1)}%`;
};