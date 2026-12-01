-- phpMyAdmin SQL Dump
-- version 5.2.3-2.fc44
-- https://www.phpmyadmin.net/
--
-- Host: localhost
-- Tempo de geração: 01/12/2026 às 20:11
-- Versão do servidor: 11.8.8-MariaDB
-- Versão do PHP: 8.5.12

SET SQL_MODE = "NO_AUTO_VALUE_ON_ZERO";
START TRANSACTION;
SET time_zone = "+00:00";


/*!40101 SET @OLD_CHARACTER_SET_CLIENT=@@CHARACTER_SET_CLIENT */;
/*!40101 SET @OLD_CHARACTER_SET_RESULTS=@@CHARACTER_SET_RESULTS */;
/*!40101 SET @OLD_COLLATION_CONNECTION=@@COLLATION_CONNECTION */;
/*!40101 SET NAMES utf8mb4 */;

--
-- Banco de dados: `ShelfBox`
--

-- --------------------------------------------------------

--
-- Estrutura para tabela `log`
--

CREATE TABLE `log` (
  `log_id` int(11) NOT NULL,
  `jogo` varchar(255) NOT NULL,
  `data_termino` date DEFAULT NULL,
  `ultima_vez` date NOT NULL,
  `analise` varchar(500) DEFAULT NULL,
  `nota` int(11) DEFAULT NULL,
  `status` varchar(50) NOT NULL,
  `id_user` int(11) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Despejando dados para a tabela `log`
--

INSERT INTO `log` (`log_id`, `jogo`, `data_termino`, `ultima_vez`, `analise`, `nota`, `status`, `id_user`) VALUES
(15, 'Minecraft', '2026-04-20', '2026-12-01', 'Melhor jogo de todos, uma ambientação incrivel e personagens marcantes.', 10, '100', 4);

-- --------------------------------------------------------

--
-- Estrutura para tabela `users`
--

CREATE TABLE `users` (
  `id_user` int(11) NOT NULL,
  `username` varchar(50) NOT NULL,
  `birth` date NOT NULL,
  `email` varchar(255) NOT NULL,
  `password` varchar(255) NOT NULL,
  `data_criacao` datetime NOT NULL,
  `foto` varchar(255) DEFAULT NULL
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Despejando dados para a tabela `users`
--

INSERT INTO `users` (`id_user`, `username`, `birth`, `email`, `password`, `data_criacao`, `foto`) VALUES
(4, 'BellaXiao', '2005-09-29', 'dekyifprtb@gmail.com', '$2b$10$dFG.yaYHGsooNDvl9BKxaetCrxBfZ0W7pNwoDRTUixei7JoFml6Z2', '2026-12-01 13:38:26', NULL);

-- --------------------------------------------------------

--
-- Estrutura para tabela `user_mfa`
--

CREATE TABLE `user_mfa` (
  `id_user` int(11) NOT NULL,
  `segredo` varchar(1024) DEFAULT NULL,
  `ultimo_passo` bigint(20) DEFAULT NULL,
  `falhas` int(10) UNSIGNED NOT NULL DEFAULT 0,
  `inicio_janela` bigint(20) NOT NULL DEFAULT 0
) ENGINE=InnoDB DEFAULT CHARSET=utf8mb4 COLLATE=utf8mb4_uca1400_ai_ci;

--
-- Despejando dados para a tabela `user_mfa`
--

INSERT INTO `user_mfa` (`id_user`, `segredo`, `ultimo_passo`, `falhas`, `inicio_janela`) VALUES
(4, 'eyJhbGciOiJkaXIiLCJlbmMiOiJBMjU2R0NNIn0..eJnYpYGcBOn6Uro-.unDFN7HXu9aUSsiWXzrAtdt2JDVbo-WBk29qoY6_kRdaB5L7TMqzEAlcae6UaqZGh22_NS9UFa8FLNTd5brlvcE3oV_iWRYrtw.srcLymYUDkJ80OXKr4vOfg', 59871690, 0, 0);

--
-- Índices para tabelas despejadas
--

--
-- Índices de tabela `log`
--
ALTER TABLE `log`
  ADD PRIMARY KEY (`log_id`),
  ADD KEY `fk_log_user` (`id_user`);

--
-- Índices de tabela `users`
--
ALTER TABLE `users`
  ADD PRIMARY KEY (`id_user`),
  ADD UNIQUE KEY `username` (`username`);

--
-- Índices de tabela `user_mfa`
--
ALTER TABLE `user_mfa`
  ADD PRIMARY KEY (`id_user`);

--
-- AUTO_INCREMENT para tabelas despejadas
--

--
-- AUTO_INCREMENT de tabela `log`
--
ALTER TABLE `log`
  MODIFY `log_id` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=16;

--
-- AUTO_INCREMENT de tabela `users`
--
ALTER TABLE `users`
  MODIFY `id_user` int(11) NOT NULL AUTO_INCREMENT, AUTO_INCREMENT=7;

--
-- Restrições para tabelas despejadas
--

--
-- Restrições para tabelas `log`
--
ALTER TABLE `log`
  ADD CONSTRAINT `fk_log_user` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`);

--
-- Restrições para tabelas `user_mfa`
--
ALTER TABLE `user_mfa`
  ADD CONSTRAINT `fk_user_mfa_users` FOREIGN KEY (`id_user`) REFERENCES `users` (`id_user`) ON DELETE CASCADE;
COMMIT;

/*!40101 SET CHARACTER_SET_CLIENT=@OLD_CHARACTER_SET_CLIENT */;
/*!40101 SET CHARACTER_SET_RESULTS=@OLD_CHARACTER_SET_RESULTS */;
/*!40101 SET COLLATION_CONNECTION=@OLD_COLLATION_CONNECTION */;
