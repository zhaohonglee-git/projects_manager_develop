/**
 * 格式化金额显示
 * 数据库存储单位：万元
 * 前端显示单位：纯数值（不带单位）
 */

/**
 * 直接显示数据库中的金额数值
 * @param amount 金额（万元）
 * @returns 格式化后的金额字符串，如 "52"
 */
export function formatAmountToWan(amount: number | null | undefined): string {
  if (amount === null || amount === undefined) {
    return '-';
  }
  
  // 如果是整数，直接显示
  if (Number.isInteger(amount)) {
    return `${amount}`;
  }
  
  // 如果是小数，保留2位小数并去掉末尾的0
  return `${parseFloat(amount.toFixed(2))}`;
}

// 注意：数据库现在直接存储万元，前端显示纯数值不带单位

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